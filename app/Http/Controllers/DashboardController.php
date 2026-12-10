<?php

namespace App\Http\Controllers;

use App\Models\Agenda;
use App\Models\Unit;
use App\Support\AgendaSuggestions;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

/**
 * Dashboard (agenda hari ini per unit) dan Kalender (mingguan, semua unit / per biro).
 * Status "sekarang" dihitung di browser dari agenda + jam WIB, supaya berganti
 * sendiri tanpa menunggu server. Data di-poll ulang tiap ±30 detik.
 */
class DashboardController extends Controller
{
    private const VIEWS = ['timeGridDay', 'timeGridWeek', 'dayGridMonth', 'multiMonthYear', 'listWeek'];

    public function index()
    {
        $today = Carbon::today();

        // Hari ini s.d. 60 hari ke depan: untuk kartu hari ini, cari waktu ketemu, dan rekap WA.
        $agendas = Agenda::overlapping($today->toDateString(), $today->copy()->addDays(60)->toDateString())->get();

        return Inertia::render('Dashboard/Index', [
            'units' => $this->units(),
            'agendas' => $this->client($agendas),
            'today' => $today->toDateString(),
            'generatedAt' => now()->toIso8601String(),
        ]);
    }

    /**
     * Halaman publik tanpa login: posisi & agenda pimpinan hari ini s.d. 1 bulan ke depan.
     * Hanya data yang memang tampil di papan agenda (unit, pejabat, jadwal); tanpa data akun.
     */
    public function publicBoard(Request $request)
    {
        $today = Carbon::today();
        $agendas = Agenda::overlapping($today->toDateString(), $today->copy()->addDays(31)->toDateString())->get();

        // Tab kalender: rentang mengikuti tampilan (start/end dari browser), maks ±1 tahun.
        $start = $this->parseDate($request->query('start')) ?? $today->copy()->startOfMonth()->startOfWeek(Carbon::MONDAY);
        $end = $this->parseDate($request->query('end')) ?? $start->copy()->addDays(41);
        if ($end->lt($start) || $start->diffInDays($end) > 400) {
            $end = $start->copy()->addDays(41);
        }
        $calAgendas = Agenda::overlapping($start->toDateString(), $end->toDateString())->get();

        return Inertia::render('Public/Index', [
            'units' => $this->units(),
            'agendas' => $this->client($agendas),
            'calendar' => [
                'agendas' => $this->client($calAgendas),
                'range' => ['start' => $start->toDateString(), 'end' => $end->toDateString()],
            ],
            'today' => $today->toDateString(),
            'generatedAt' => now()->toIso8601String(),
        ]);
    }

    /** Mode layar TV (publik, tanpa login): posisi sekarang + jadwal hari ini & besok. */
    public function tv()
    {
        $today = Carbon::today();
        $agendas = Agenda::overlapping($today->toDateString(), $today->copy()->addDay()->toDateString())->get();

        return Inertia::render('Tv/Index', [
            'units' => $this->units(),
            'agendas' => $this->client($agendas),
            'generatedAt' => now()->toIso8601String(),
        ]);
    }

    public function calendar(Request $request)
    {
        $today = Carbon::today();
        $date = $this->parseDate($request->query('date')) ?? $today->copy();
        $view = in_array($request->query('view'), self::VIEWS, true) ? $request->query('view') : 'dayGridMonth';

        // Rentang data mengikuti tampilan kalender (dikirim browser lewat start/end).
        // Bawaan: grid bulan yang memuat tanggal terpilih. Maksimal ±1 tahun supaya ringan.
        $start = $this->parseDate($request->query('start')) ?? $date->copy()->startOfMonth()->startOfWeek(Carbon::MONDAY);
        $end = $this->parseDate($request->query('end')) ?? $start->copy()->addDays(41);
        if ($end->lt($start) || $start->diffInDays($end) > 400) {
            $end = $start->copy()->addDays(41);
        }

        // Agenda hari ini selalu ikut, untuk panel "Jadwal hari ini".
        $agendas = Agenda::overlapping($start->toDateString(), $end->toDateString())
            ->orWhere(fn ($q) => $q->overlapping($today->toDateString(), $today->toDateString()))
            ->get();

        $user = $request->user();

        return Inertia::render('Calendar/Index', [
            'units' => $this->units(),
            'agendas' => $this->client($agendas),
            'range' => ['start' => $start->toDateString(), 'end' => $end->toDateString()],
            'date' => $date->toDateString(),
            'view' => $view,
            'today' => $today->toDateString(),
            'generatedAt' => now()->toIso8601String(),
            'myUnitId' => $user->isTu() ? $user->unit_id : null,
            ...($user->isTu() && $user->unit_id ? AgendaSuggestions::forUnit($user->unit_id) : ['locationSuggestions' => [], 'titleSuggestions' => []]),
        ]);
    }

    private function units()
    {
        return Unit::where('active', true)->ordered()->with('official')->get()
            ->map(fn (Unit $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'full_name' => $u->full_name ?: $u->name,
                'leader_title' => $u->leader_title,
                'official' => $u->official?->only(['id', 'name', 'position']),
            ]);
    }

    private function client($agendas)
    {
        return $agendas->unique('id')->sortBy(['start_date', 'start_time'])->values()->map->toClient();
    }

    private function parseDate(?string $value): ?Carbon
    {
        if (! $value || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        try {
            return Carbon::createFromFormat('Y-m-d', $value)->startOfDay();
        } catch (\Throwable) {
            return null;
        }
    }
}
