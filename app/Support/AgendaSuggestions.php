<?php

namespace App\Support;

use App\Models\Agenda;
use Illuminate\Support\Facades\DB;

/** Saran lokasi & kegiatan dari riwayat satu unit (paling sering dipakai dulu). */
class AgendaSuggestions
{
    public static function forUnit(int $unitId): array
    {
        $locations = Agenda::where('unit_id', $unitId)
            ->select('location', DB::raw('count(*) as n'), DB::raw('max(updated_at) as last'))
            ->groupBy('location')->orderByDesc('n')->orderByDesc('last')->limit(12)->get()
            ->map(fn ($r) => [
                'location' => $r->location,
                'status' => Agenda::where('unit_id', $unitId)->where('location', $r->location)
                    ->latest('updated_at')->value('status') ?? 'rapat_luar',
            ]);

        $titles = Agenda::where('unit_id', $unitId)
            ->select('title', DB::raw('count(*) as n'))
            ->groupBy('title')->orderByDesc('n')->limit(30)->pluck('title');

        return ['locationSuggestions' => $locations, 'titleSuggestions' => $titles];
    }
}
