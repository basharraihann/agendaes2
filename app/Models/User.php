<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use Notifiable;

    public const ROLES = [
        'admin' => 'Admin',
        'tu' => 'TU unit',
        'sesmenko' => 'TU Sesmenko (jadwalkan rapat)',
        'viewer' => 'Pemantau (viewer)',
    ];

    protected $fillable = ['name', 'username', 'email', 'password', 'role', 'unit_id', 'active'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'active' => 'boolean',
        ];
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function pushSubscriptions(): HasMany
    {
        return $this->hasMany(PushSubscription::class);
    }

    /** Gaya avatar DiceBear yang boleh dipilih (harus sama dengan resources/js/lib/avatar.js). */
    public const AVATAR_STYLES = [
        'initials', 'cats', 'notionists', 'avataaars', 'adventurer', 'lorelei', 'micah',
        'personas', 'big-smile', 'open-peeps', 'fun-emoji', 'bottts', 'pixel-art',
    ];

    /**
     * URL foto unggahan, atau null. Tanpa foto, avatar DiceBear (avatar_style + avatar_seed)
     * dibuat di browser oleh resources/js/lib/avatar.js.
     */
    public function photoUrl(): ?string
    {
        return $this->avatar ? asset('uploads/avatars/'.$this->avatar) : null;
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isTu(): bool
    {
        return $this->role === 'tu';
    }

    /** Boleh menjadwalkan rapat lintas unit (TU Sesmenko & admin). */
    public function canScheduleMeetings(): bool
    {
        return in_array($this->role, ['sesmenko', 'admin'], true);
    }

    public function canViewDashboard(): bool
    {
        return in_array($this->role, ['admin', 'viewer'], true);
    }

    public function homeRoute(): string
    {
        return 'dashboard';
    }
}
