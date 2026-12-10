<?php

namespace App\Http\Controllers;

use App\Models\Agenda;
use App\Support\AgendaSuggestions;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Input agenda oleh akun TU. Setiap TU hanya bisa menambah, mengubah, dan
 * menghapus agenda pejabat di unitnya sendiri; pejabat diambil otomatis dari unit akun.
 * Endpoint simpan/ubah/hapus juga dipakai dari halaman Kalender.
 */
class TuAgendaController extends Controller
{
    public function store(Request $request)
    {
        $unit = $request->user()->unit()->with('official')->firstOrFail();
        abort_unless($unit->official, 422, 'Unit ini belum memiliki pejabat. Silakan hubungi administrator.');

        Agenda::create([
            ...$this->validated($request),
            'unit_id' => $unit->id,
            'official_id' => $unit->official->id,
            'created_by' => $request->user()->id,
            'updated_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Agenda berhasil disimpan.');
    }

    /** Beberapa agenda sekaligus dari satu form (maks. 5). Semua disimpan atau tidak sama sekali. */
    public function storeMany(Request $request)
    {
        $unit = $request->user()->unit()->with('official')->firstOrFail();
        abort_unless($unit->official, 422, 'Unit ini belum memiliki pejabat. Silakan hubungi administrator.');

        $request->validate(['agendas' => ['required', 'array', 'min:1', 'max:5']], [
            'agendas.max' => 'Maksimal 5 agenda sekali simpan.',
        ]);

        $rows = [];
        $errors = [];
        foreach (array_values($request->input('agendas')) as $i => $item) {
            try {
                $rows[] = $this->normalize(is_array($item) ? $item : [], "agendas.$i.");
            } catch (ValidationException $e) {
                $errors += $e->errors();
            }
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        DB::transaction(function () use ($rows, $unit, $request) {
            foreach ($rows as $data) {
                Agenda::create([
                    ...$data,
                    'unit_id' => $unit->id,
                    'official_id' => $unit->official->id,
                    'created_by' => $request->user()->id,
                    'updated_by' => $request->user()->id,
                ]);
            }
        });

        $n = count($rows);

        return back()->with('success', $n > 1 ? "$n agenda berhasil disimpan." : 'Agenda berhasil disimpan.');
    }

    /** Satu tap: "Di kantor seharian" untuk tanggal tertentu. */
    public function office(Request $request)
    {
        $unit = $request->user()->unit()->with('official')->firstOrFail();
        abort_unless($unit->official, 422, 'Unit ini belum memiliki pejabat. Silakan hubungi administrator.');

        $date = $request->validate(['date' => ['required', 'date_format:Y-m-d']])['date'];

        $exists = Agenda::where('official_id', $unit->official->id)
            ->where('status', 'kantor')->whereNull('start_time')
            ->where('start_date', '<=', $date)->where('end_date', '>=', $date)->exists();

        if (! $exists) {
            Agenda::create([
                'unit_id' => $unit->id,
                'official_id' => $unit->official->id,
                'start_date' => $date,
                'end_date' => $date,
                'title' => 'Di kantor',
                'location' => 'Kantor',
                'status' => 'kantor',
                'created_by' => $request->user()->id,
                'updated_by' => $request->user()->id,
            ]);
        }

        return back()->with('success', 'Pimpinan ditandai berada di kantor sepanjang hari.');
    }

    public function update(Request $request, Agenda $agenda)
    {
        $this->authorizeUnit($request, $agenda);
        abort_if($agenda->meeting_uid, 403, 'Rapat ini dibuat oleh TU Sesmenko sehingga tidak dapat diubah, hanya dapat dihapus.');

        $agenda->update([...$this->validated($request), 'updated_by' => $request->user()->id]);

        return back()->with('success', 'Agenda berhasil diperbarui.');
    }

    public function destroy(Request $request, Agenda $agenda)
    {
        $this->authorizeUnit($request, $agenda);
        $agenda->delete();

        return back()->with('success', 'Agenda berhasil dihapus.');
    }

    private function authorizeUnit(Request $request, Agenda $agenda): void
    {
        abort_unless($agenda->unit_id === $request->user()->unit_id, 403, 'Agenda ini milik unit lain sehingga tidak dapat diubah dari akun Anda.');
    }

    private function validated(Request $request): array
    {
        return $this->normalize($request->all());
    }

    /**
     * Validasi & rapikan satu agenda. $prefix dipakai agar pesan galat
     * menunjuk ke baris yang tepat (mis. "agendas.1.title").
     */
    public static function normalize(array $input, string $prefix = ''): array
    {
        // Posisi "Di kantor" lokasinya selalu Kantor.
        if (($input['status'] ?? null) === 'kantor') {
            $input['location'] = 'Kantor';
        }

        $validator = Validator::make($input, [
            'title' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(array_keys(Agenda::STATUSES))],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'start_time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
        ], [
            'title.required' => 'Kegiatan wajib diisi.',
            'location.required' => 'Lokasi wajib diisi.',
            'end_date.after_or_equal' => 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
        ]);

        if ($validator->fails()) {
            $errors = [];
            foreach ($validator->errors()->messages() as $field => $messages) {
                $errors[$prefix.$field] = $messages;
            }
            throw ValidationException::withMessages($errors);
        }

        $data = $validator->validated();
        $data['end_date'] = $data['end_date'] ?? $data['start_date'];

        if (! empty($data['start_time']) && ! empty($data['end_time'])
            && $data['start_date'] === $data['end_date'] && $data['end_time'] <= $data['start_time']) {
            throw ValidationException::withMessages([$prefix.'end_time' => 'Jam selesai harus setelah jam mulai.']);
        }

        if (empty($data['start_time'])) {
            $data['start_time'] = null;
            $data['end_time'] = null; // jam selesai tanpa jam mulai diabaikan
        }

        return $data;
    }
}
