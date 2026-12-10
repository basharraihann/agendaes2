<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Agenda extends Model
{
    public const STATUSES = [
        'kantor' => 'Di kantor',
        'rapat_luar' => 'Rapat luar',
        'dinas_luar' => 'Dinas luar',
        'cuti' => 'Cuti',
    ];

    protected $fillable = [
        'unit_id', 'official_id', 'start_date', 'end_date', 'start_time', 'end_time',
        'title', 'location', 'status', 'meeting_uid', 'created_by', 'updated_by',
    ];

    protected static function booted(): void
    {
        // Catat setiap perubahan ke riwayat (AgendaLog).
        static::created(fn (Agenda $a) => AgendaLog::record($a, 'dibuat'));
        static::updated(fn (Agenda $a) => AgendaLog::record($a, 'diubah'));
        static::deleted(fn (Agenda $a) => AgendaLog::record($a, 'dihapus'));
    }

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
        ];
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function official(): BelongsTo
    {
        return $this->belongsTo(Official::class);
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /** Agenda yang bersinggungan dengan rentang tanggal [from, to]. */
    public function scopeOverlapping(Builder $query, string $from, string $to): Builder
    {
        return $query->where('start_date', '<=', $to)->where('end_date', '>=', $from);
    }

    /** Bentuk ringkas untuk dikirim ke React. */
    public function toClient(): array
    {
        return [
            'id' => $this->id,
            'unit_id' => $this->unit_id,
            'official_id' => $this->official_id,
            'start_date' => $this->start_date->format('Y-m-d'),
            'end_date' => $this->end_date->format('Y-m-d'),
            'start_time' => $this->start_time ? substr($this->start_time, 0, 5) : null,
            'end_time' => $this->end_time ? substr($this->end_time, 0, 5) : null,
            'title' => $this->title,
            'location' => $this->location,
            'status' => $this->status,
            'meeting_uid' => $this->meeting_uid,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
