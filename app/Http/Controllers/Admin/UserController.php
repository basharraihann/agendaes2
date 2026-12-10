<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/Users', [
            'users' => User::with('unit:id,name')->orderByRaw("case role when 'admin' then 0 when 'sesmenko' then 1 when 'viewer' then 2 else 3 end")->orderBy('unit_id')->orderBy('username')->get()
                ->map(fn (User $u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'username' => $u->username,
                    'role' => $u->role,
                    'unit_id' => $u->unit_id,
                    'unit_name' => $u->unit?->name,
                    'active' => $u->active,
                    'photo' => $u->photoUrl(),
                    'avatar_style' => $u->avatar_style ?: 'initials',
                    'avatar_seed' => $u->avatar_seed ?: $u->name,
                ]),
            'units' => Unit::ordered()->get(['id', 'name']),
            'roles' => User::ROLES,
        ]);
    }

    public function store(Request $request)
    {
        User::create($this->validated($request));

        return back()->with('success', 'Akun baru berhasil dibuat.');
    }

    public function update(Request $request, User $user)
    {
        $data = $this->validated($request, $user);

        if ($user->id === $request->user()->id && ($data['role'] !== 'admin' || ! ($data['active'] ?? true))) {
            return back()->with('error', 'Peran akun Anda sendiri tidak dapat diturunkan atau dinonaktifkan.');
        }

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);

        return back()->with('success', 'Data akun berhasil diperbarui.');
    }

    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'Akun Anda sendiri tidak dapat dihapus.');
        }

        $user->delete();

        return back()->with('success', 'Akun berhasil dihapus.');
    }

    private function validated(Request $request, ?User $user = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'username' => ['required', 'string', 'max:50', 'regex:/^[a-z0-9._-]+$/', Rule::unique('users', 'username')->ignore($user?->id)],
            'role' => ['required', Rule::in(array_keys(User::ROLES))],
            'unit_id' => ['nullable', 'required_if:role,tu', 'exists:units,id'],
            'active' => ['nullable', 'boolean'],
            'password' => [$user ? 'nullable' : 'required', Password::min(8)],
        ], [
            'username.regex' => 'Nama pengguna hanya boleh berisi huruf kecil, angka, titik, tanda minus, dan garis bawah.',
            'username.unique' => 'Nama pengguna sudah digunakan.',
            'unit_id.required_if' => 'Akun TU wajib memiliki unit.',
            'password.required' => 'Kata sandi wajib diisi.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
        ]);

        if ($data['role'] !== 'tu') {
            $data['unit_id'] = null;
        }

        return $data;
    }
}
