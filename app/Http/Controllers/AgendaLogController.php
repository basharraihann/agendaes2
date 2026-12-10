<?php

namespace App\Http\Controllers;

use App\Models\AgendaLog;
use App\Models\Official;
use App\Models\Unit;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Halaman "Riwayat perubahan". Admin, TU Sesmenko, dan pemantau melihat semua unit;
 * TU unit hanya melihat riwayat unitnya sendiri.
 */
class AgendaLogController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $unitId = $user->isTu() ? $user->unit_id : ($request->integer('unit') ?: null);
        $action = in_array($request->query('aksi'), ['dibuat', 'diubah', 'dihapus'], true) ? $request->query('aksi') : null;

        $logs = AgendaLog::with(['user:id,name,username', 'unit:id,name'])
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->when($action, fn ($q) => $q->where('action', $action))
            ->latest('id')
            ->paginate(30)
            ->withQueryString();

        $officials = Official::whereIn('id', $logs->getCollection()->pluck('snapshot.official_id')->filter()->unique())->pluck('name', 'id');

        return Inertia::render('Logs/Index', [
            'logs' => $logs->through(fn (AgendaLog $l) => [
                'id' => $l->id,
                'action' => $l->action,
                'at' => $l->created_at->toIso8601String(),
                'user' => $l->user?->name ?? 'Sistem',
                'unit' => $l->unit?->name,
                'official' => $officials[$l->snapshot['official_id'] ?? 0] ?? null,
                'snapshot' => $l->snapshot,
                'changes' => $l->changes,
            ]),
            'units' => $user->isTu() ? [] : Unit::ordered()->get(['id', 'name']),
            'filters' => ['unit' => $unitId, 'aksi' => $action],
            'lockedUnit' => $user->isTu() ? $user->unit?->name : null,
        ]);
    }
}
