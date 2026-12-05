<?php

namespace App\Http\Controllers;

use App\Actions\Users\CreateUser;
use App\Actions\Users\ResetUserPassword;
use App\Actions\Users\ToggleUserActive;
use App\Actions\Users\UpdateUser;
use App\Enums\UserRole;
use App\Exports\UsersExport;
use App\Http\Requests\Users\ResetUserPasswordRequest;
use App\Http\Requests\Users\StoreUserRequest;
use App\Http\Requests\Users\UpdateUserRequest;
use App\Models\User;
use App\Services\ActivityLogService;
use App\Services\UserQueryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * The reference module: copy its shape for new ones. The controller only wires
 * things together: FormRequests validate, Actions change data (in a transaction,
 * with an activity log entry), the QueryService builds the list for the page and
 * the exports alike.
 */
class UserController extends Controller
{
    public function __construct(private readonly UserQueryService $users) {}

    public function index(Request $request): Response
    {
        $list = $this->users->listQuery($request);
        $users = $this->users->paginate($list);

        return Inertia::render('users/index', [
            'users' => $users,
            'filters' => $list->toArray($users->currentPage()),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('users/create');
    }

    public function store(StoreUserRequest $request, CreateUser $action): RedirectResponse
    {
        $user = $action->handle($request->validated());

        return redirect()->route('users.index')
            ->with('success', "Pengguna {$user->username} ditambahkan.");
    }

    public function edit(User $user): Response
    {
        return Inertia::render('users/edit', [
            'user' => UserQueryService::row($user),
        ]);
    }

    public function update(UpdateUserRequest $request, User $user, UpdateUser $action): RedirectResponse
    {
        $action->handle($user, $request->validated(), $request->user());

        return redirect()->route('users.index')
            ->with('success', "Pengguna {$user->username} diperbarui.");
    }

    public function resetPassword(ResetUserPasswordRequest $request, User $user, ResetUserPassword $action): RedirectResponse
    {
        $action->handle(
            $user,
            $request->validated('password'),
            $user->is($request->user()) ? $request->session()->getId() : null,
        );

        return back()->with('success', "Kata sandi {$user->username} diatur ulang.");
    }

    public function toggleActive(Request $request, User $user, ToggleUserActive $action): RedirectResponse
    {
        $action->handle($user, $request->user());

        return back()->with('success', $user->is_active
            ? "Pengguna {$user->username} diaktifkan."
            : "Pengguna {$user->username} dinonaktifkan.");
    }

    /** GET /users/export/{format}?<list filters>: the list as on screen, without paging. */
    public function export(Request $request, string $format): HttpResponse
    {
        $list = $this->users->listQuery($request);

        $summary = $list->describe(
            ['role' => 'Peran', 'status' => 'Status'],
            [
                'role' => array_combine(UserRole::values(), array_map(fn (UserRole $role) => $role->label(), UserRole::cases())),
                'status' => ['active' => 'Aktif', 'inactive' => 'Nonaktif'],
            ],
            'Dibuat',
        );

        ActivityLogService::log('user.exported', description: 'Mengekspor daftar pengguna ('.strtoupper($format).')');

        return (new UsersExport($this->users->query($list), $summary))->download($format, 'pengguna');
    }
}
