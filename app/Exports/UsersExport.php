<?php

namespace App\Exports;

use App\Models\User;

/** @extends TableExport<User> */
class UsersExport extends TableExport
{
    public function title(): string
    {
        return 'Daftar Pengguna';
    }

    public function headings(): array
    {
        return ['Nama', 'Username', 'Peran', 'Status', 'Login terakhir', 'Dibuat'];
    }

    /** @param User $row */
    public function map($row): array
    {
        return [
            $row->name,
            $row->username,
            $row->role->label(),
            $row->is_active ? 'Aktif' : 'Nonaktif',
            $row->last_login_at?->format('d/m/Y H:i') ?? '-',
            $row->created_at->format('d/m/Y H:i'),
        ];
    }
}
