<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActivityLogsController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $aksi = trim((string) $request->query('aksi', ''));
        $userId = trim((string) $request->query('user_id', ''));

        $logs = ActivityLog::with('user:id,name,nrp_nip,role')
            ->when($search !== '', fn ($query) => $query->where(function ($q) use ($search) {
                $q->where('keterangan', 'like', "%{$search}%")
                    ->orWhere('aksi', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('nrp_nip', 'like', "%{$search}%"));
            }))
            ->when($aksi !== '', fn ($q) => $q->where('aksi', $aksi))
            ->when($userId !== '', fn ($q) => $q->where('user_id', $userId))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $actions = ActivityLog::query()
            ->select('aksi')
            ->distinct()
            ->orderBy('aksi')
            ->pluck('aksi');

        return Inertia::render('Admin/ActivityLogs/Index', [
            'logs' => $logs,
            'actions' => $actions,
            'users' => User::orderBy('name')->get(['id', 'name', 'nrp_nip']),
            'filters' => [
                'search' => $search,
                'aksi' => $aksi,
                'user_id' => $userId,
            ],
        ]);
    }
}
