<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Support\ListQuery;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Read-only audit trail for admins. */
class ActivityLogController extends Controller
{
    public function index(Request $request): Response
    {
        $actions = ActivityLog::query()->distinct()->orderBy('action')->pluck('action')->all();

        $list = ListQuery::fromRequest(
            $request,
            sortable: ['created_at', 'action'],
            filters: ['action' => $actions],
            defaultSort: '-created_at',
        );

        $query = ActivityLog::query()->with('user:id,name,username');
        $list->applySearch($query, ['description', 'ip_address', 'user.name', 'user.username']);
        $list->applyDateRange($query, 'created_at');
        if ($selected = $list->filter('action')) {
            $query->whereIn('action', $selected);
        }
        $list->applySort($query);

        $logs = $query->paginate($list->perPage)->withQueryString()->through(fn (ActivityLog $log) => [
            'id' => $log->id,
            'action' => $log->action,
            'description' => $log->description,
            'properties' => $log->properties,
            'ip_address' => $log->ip_address,
            'created_at' => $log->created_at->toIso8601String(),
            'user' => $log->user?->only('id', 'name', 'username'),
        ]);

        return Inertia::render('activity-logs/index', [
            'logs' => $logs,
            'filters' => $list->toArray($logs->currentPage()),
            'actions' => $actions,
        ]);
    }
}
