<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

/**
 * Writes the audit trail. Call it inside the same DB transaction as the change,
 * so a rolled-back change leaves no log entry:
 *
 *   ActivityLogService::log('user.updated', $user, $old, $user->only(array_keys($old)), "Mengubah pengguna {$user->username}");
 *
 * Only attributes that differ between $old and $new are stored, and hidden
 * attributes (password, remember_token) never are.
 */
final class ActivityLogService
{
    /**
     * @param  array<string, mixed>  $old
     * @param  array<string, mixed>  $new
     */
    public static function log(
        string $action,
        ?Model $subject = null,
        array $old = [],
        array $new = [],
        ?string $description = null,
        ?User $actor = null,
    ): ActivityLog {
        $hidden = $subject?->getHidden() ?? [];
        $old = self::normalize(array_diff_key($old, array_flip($hidden)));
        $new = self::normalize(array_diff_key($new, array_flip($hidden)));

        $changed = array_keys(array_filter(
            $new + $old,
            fn ($value, $key) => ($old[$key] ?? null) !== ($new[$key] ?? null),
            ARRAY_FILTER_USE_BOTH,
        ));
        $properties = array_filter([
            'old' => array_intersect_key($old, array_flip($changed)),
            'new' => array_intersect_key($new, array_flip($changed)),
        ]);

        $actor ??= Auth::user();

        return ActivityLog::create([
            'user_id' => $actor?->getKey(),
            'action' => $action,
            'subject_type' => $subject?->getMorphClass(),
            'subject_id' => $subject?->getKey(),
            'description' => mb_substr($description ?? $action, 0, 255),
            'properties' => $properties !== [] ? $properties : null,
            'ip_address' => Request::ip(),
        ]);
    }

    /**
     * Enums to their value, dates to ISO strings, so old and new compare equal when
     * nothing changed and the JSON stays readable.
     *
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    private static function normalize(array $values): array
    {
        return array_map(fn ($value) => match (true) {
            $value instanceof \BackedEnum => $value->value,
            $value instanceof \DateTimeInterface => $value->format(DATE_ATOM),
            default => $value,
        }, $values);
    }
}
