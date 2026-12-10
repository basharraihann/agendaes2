<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class UnitController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/Units', [
            'units' => Unit::ordered()->with('official')->withCount(['users', 'agendas'])->get()
                ->map(fn (Unit $u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'full_name' => $u->full_name,
                    'leader_title' => $u->leader_title,
                    'sort_order' => $u->sort_order,
                    'active' => $u->active,
                    'official_name' => $u->official?->name,
                    'official_position' => $u->official?->position,
                    'users_count' => $u->users_count,
                    'agendas_count' => $u->agendas_count,
                ]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        DB::transaction(function () use ($data) {
            $unit = Unit::create([
                'name' => $data['name'],
                'full_name' => $data['full_name'] ?? null,
                'leader_title' => $data['leader_title'],
                'sort_order' => $data['sort_order'] ?? (Unit::max('sort_order') + 1),
                'active' => $data['active'] ?? true,
            ]);
            $unit->officials()->create([
                'name' => $data['official_name'],
                'position' => $data['official_position'] ?? null,
            ]);
        });

        return back()->with('success', 'Unit baru berhasil ditambahkan.');
    }

    public function update(Request $request, Unit $unit)
    {
        $data = $this->validated($request, $unit);

        DB::transaction(function () use ($unit, $data) {
            $unit->update([
                'name' => $data['name'],
                'full_name' => $data['full_name'] ?? null,
                'leader_title' => $data['leader_title'],
                'sort_order' => $data['sort_order'] ?? $unit->sort_order,
                'active' => $data['active'] ?? $unit->active,
            ]);

            $official = $unit->official;
            if (! $official) {
                $unit->officials()->create(['name' => $data['official_name'], 'position' => $data['official_position'] ?? null]);
            } elseif (! empty($data['replace_official']) && $official->name !== $data['official_name']) {
                // Pejabat berganti: pejabat lama dinonaktifkan, agenda lamanya tetap tersimpan.
                $official->update(['active' => false]);
                $unit->officials()->create(['name' => $data['official_name'], 'position' => $data['official_position'] ?? null]);
            } else {
                $official->update(['name' => $data['official_name'], 'position' => $data['official_position'] ?? null]);
            }
        });

        return back()->with('success', 'Data unit berhasil diperbarui.');
    }

    public function destroy(Unit $unit)
    {
        if ($unit->agendas()->exists() || $unit->users()->exists()) {
            $unit->update(['active' => false]);

            return back()->with('success', 'Unit ini masih memiliki agenda atau akun sehingga hanya dinonaktifkan, tidak dihapus.');
        }

        $unit->delete();

        return back()->with('success', 'Unit berhasil dihapus.');
    }

    private function validated(Request $request, ?Unit $unit = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:units,name'.($unit ? ','.$unit->id : '')],
            'full_name' => ['nullable', 'string', 'max:190'],
            'leader_title' => ['required', 'string', 'max:50'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'active' => ['nullable', 'boolean'],
            'official_name' => ['required', 'string', 'max:150'],
            'official_position' => ['nullable', 'string', 'max:150'],
            'replace_official' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama unit wajib diisi.',
            'name.unique' => 'Nama unit ini sudah digunakan.',
            'official_name.required' => 'Nama pejabat wajib diisi.',
        ]);
    }
}
