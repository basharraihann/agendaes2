<?php

namespace App\Http\Controllers;

use App\Models\Agenda;
use App\Models\Official;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * "Jadwalkan rapat" oleh TU Sesmenko (dan admin): satu rapat langsung menjadi
 * agenda di setiap pimpinan yang diundang, terikat oleh satu meeting_uid.
 */
class MeetingController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'official_ids' => ['required', 'array', 'min:1'],
            'official_ids.*' => ['integer', Rule::exists('officials', 'id')->where('active', true)],
            'date' => ['required', 'date_format:Y-m-d'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'title' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['kantor', 'rapat_luar'])],
        ], [
            'official_ids.required' => 'Pilih minimal satu Eselon 2.',
            'title.required' => 'Nama rapat wajib diisi.',
            'location.required' => 'Tempat rapat wajib diisi.',
            'end_time.after' => 'Jam selesai harus setelah jam mulai.',
        ]);

        $officials = Official::with('unit:id,name')->whereIn('id', array_unique($data['official_ids']))->get();

        // Tolak bila ada pimpinan yang sudah punya agenda bentrok di jam itu.
        $clashes = $officials->filter(fn (Official $o) => $this->clash($o->id, $data['date'], $data['start_time'], $data['end_time']))
            ->map(fn (Official $o) => $o->unit?->name ?? $o->name);
        if ($clashes->isNotEmpty()) {
            throw ValidationException::withMessages([
                'official_ids' => 'Jadwal bentrok dengan agenda '.$clashes->join(', ', ' dan ').'. Pilih jam lain atau hubungi TU terkait.',
            ]);
        }

        $uid = (string) Str::uuid();
        DB::transaction(function () use ($officials, $data, $uid, $request) {
            foreach ($officials as $o) {
                Agenda::create([
                    'unit_id' => $o->unit_id,
                    'official_id' => $o->id,
                    'start_date' => $data['date'],
                    'end_date' => $data['date'],
                    'start_time' => $data['start_time'],
                    'end_time' => $data['end_time'],
                    'title' => $data['title'],
                    'location' => $data['location'],
                    'status' => $data['status'],
                    'meeting_uid' => $uid,
                    'created_by' => $request->user()->id,
                    'updated_by' => $request->user()->id,
                ]);
            }
        });

        return back()->with('success', "Rapat dijadwalkan untuk {$officials->count()} Eselon 2.");
    }

    /** Batalkan rapat: hapus agenda rapat ini di semua peserta. */
    public function destroy(string $uid)
    {
        $agendas = Agenda::where('meeting_uid', $uid)->get();
        abort_if($agendas->isEmpty(), 404);

        DB::transaction(fn () => $agendas->each->delete());

        return back()->with('success', 'Rapat dibatalkan dan dihapus dari agenda semua peserta.');
    }

    /** Ada agenda lain yang bertabrakan dengan [start, end) pada tanggal itu? */
    private function clash(int $officialId, string $date, string $start, string $end): bool
    {
        return Agenda::where('official_id', $officialId)
            ->overlapping($date, $date)
            ->get()
            ->contains(function (Agenda $a) use ($start, $end) {
                if (! $a->start_time) {
                    // Seharian: hanya bentrok bila sedang di luar kantor.
                    return $a->status !== 'kantor';
                }
                // Agenda "Kantor"/"Di kantor" berjam = sekadar hadir di kantor, tidak bentrok.
                if ($a->status === 'kantor' && in_array(mb_strtolower(trim($a->title)), ['di kantor', 'kantor'], true)) {
                    return false;
                }
                $aStart = substr($a->start_time, 0, 5);
                $aEnd = $a->end_time ? substr($a->end_time, 0, 5) : date('H:i', strtotime($aStart) + 7200);

                return $aStart < $end && $start < $aEnd;
            });
    }
}
