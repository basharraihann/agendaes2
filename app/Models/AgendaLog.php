<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Riwayat perubahan agenda: siapa membuat, mengubah, atau menghapus apa, dan kapan. */
class AgendaLog extends Model
{
    public const UPDATED_AT = null;

    /** Kolom agenda yang dicatat. */
    public const FIELDS = ['title', 'location', 'status', 'start_date', 'end_date', 'start_time', 'end_time'];

    protected $fillable = ['agenda_id', 'unit_id', 'user_id', 'action', 'snapshot', 'changes'];

    protected function casts(): array
    {
        return ['snapshot' => 'array', 'changes' => 'array', 'created_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /** Dipanggil dari event model Agenda. */
    public static function record(Agenda $agenda, string $action): void
    {
        $snap = fn (array $attrs) => collect(self::FIELDS)->mapWithKeys(fn ($f) => [$f => self::clean($f, $attrs[$f] ?? null)])
            ->put('official_id', $attrs['official_id'] ?? null)
            ->put('meeting_uid', $attrs['meeting_uid'] ?? null)
            ->all();

        $changes = null;
        if ($action === 'diubah') {
            $changes = [];
            foreach (self::FIELDS as $f) {
                $old = self::clean($f, $agenda->getOriginal($f));
                $new = self::clean($f, $agenda->getAttribute($f));
                if ($old !== $new) {
                    $changes[$f] = [$old, $new];
                }
            }
            if (! $changes) {
                return; // tidak ada perubahan isi (mis. hanya updated_by)
            }
        }

        self::create([
            'agenda_id' => $agenda->id,
            'unit_id' => $agenda->unit_id,
            'user_id' => auth()->id(),
            'action' => $action,
            'snapshot' => $snap($action === 'dihapus' ? $agenda->getOriginal() : $agenda->getAttributes()),
            'changes' => $changes,
        ]);
    }

    private static function clean(string $field, mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d');
        }
        $value = (string) $value;

        return match ($field) {
            'start_date', 'end_date' => substr($value, 0, 10),
            'start_time', 'end_time' => substr($value, 0, 5),
            default => $value,
        };
    }
}
