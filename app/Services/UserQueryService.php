<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\User;
use App\Support\ListQuery;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * The user list's filters, shared by the page and the exports so a file always
 * holds exactly what the table shows (without the paging).
 */
class UserQueryService
{
    public const SORTABLE = ['name', 'username', 'role', 'is_active', 'last_login_at', 'created_at'];

    public function listQuery(Request $request): ListQuery
    {
        return ListQuery::fromRequest(
            $request,
            sortable: self::SORTABLE,
            filters: [
                'role' => UserRole::values(),
                'status' => ['active', 'inactive'],
            ],
            defaultSort: 'name',
        );
    }

    /** @return Builder<User> */
    public function query(ListQuery $list): Builder
    {
        $query = User::query();

        $list->applySearch($query, ['name', 'username']);
        $list->applyDateRange($query, 'created_at');

        if ($roles = $list->filter('role')) {
            $query->whereIn('role', $roles);
        }

        $status = $list->filter('status');
        if (count($status) === 1) {
            $query->where('is_active', $status[0] === 'active');
        }

        $list->applySort($query);

        return $query;
    }

    /** @return LengthAwarePaginator<int, array<string, mixed>> */
    public function paginate(ListQuery $list): LengthAwarePaginator
    {
        return $this->query($list)
            ->paginate($list->perPage)
            ->withQueryString()
            ->through(fn (User $user) => self::row($user));
    }

    /** @return array<string, mixed> */
    public static function row(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'role' => $user->role->value,
            'is_active' => $user->is_active,
            'last_login_at' => $user->last_login_at?->toIso8601String(),
            'created_at' => $user->created_at->toIso8601String(),
        ];
    }
}
