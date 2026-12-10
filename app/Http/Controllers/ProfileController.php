<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Foto profil pengguna. File disimpan langsung di public/uploads/avatars
 * (tanpa storage:link) agar aman di shared hosting seperti Hostinger.
 */
class ProfileController extends Controller
{
    public const DIR = 'uploads/avatars';

    /** Ganti nama tampilan sendiri (nama pengguna untuk masuk tidak berubah). */
    public function updateName(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
        ], [
            'name.required' => 'Nama wajib diisi.',
            'name.min' => 'Nama minimal 2 karakter.',
            'name.max' => 'Nama maksimal 100 karakter.',
        ]);

        $request->user()->forceFill(['name' => trim($data['name'])])->save();

        return back()->with('success', 'Nama diperbarui.');
    }

    public function updateAvatar(Request $request): RedirectResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'avatar.required' => 'Pilih foto terlebih dahulu.',
            'avatar.image' => 'File harus berupa gambar.',
            'avatar.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'avatar.max' => 'Ukuran foto maksimal 2 MB.',
        ]);

        $user = $request->user();
        $file = $request->file('avatar');
        $name = $user->id.'-'.Str::random(12).'.'.$file->extension();
        $file->move(public_path(self::DIR), $name);

        $this->deleteFile($user->avatar);
        $user->forceFill(['avatar' => $name])->save();

        return back()->with('success', 'Foto profil diperbarui.');
    }

    /** Pakai avatar dari API DiceBear (gaya + seed); foto unggahan lama dihapus. */
    public function chooseDicebear(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'style' => ['required', 'string', Rule::in(User::AVATAR_STYLES)],
            'seed' => ['required', 'string', 'max:60'],
        ]);

        $user = $request->user();
        $this->deleteFile($user->avatar);
        $user->forceFill(['avatar' => null, 'avatar_style' => $data['style'], 'avatar_seed' => $data['seed']])->save();

        return back()->with('success', 'Avatar diperbarui.');
    }

    public function destroyAvatar(Request $request): RedirectResponse
    {
        $user = $request->user();
        $this->deleteFile($user->avatar);
        $user->forceFill(['avatar' => null])->save();

        return back()->with('success', 'Foto profil dihapus.');
    }

    private function deleteFile(?string $name): void
    {
        if (! $name) {
            return;
        }
        $path = public_path(self::DIR.'/'.basename($name));
        if (is_file($path)) {
            @unlink($path);
        }
    }
}
