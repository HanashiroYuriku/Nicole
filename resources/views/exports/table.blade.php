{{-- PDF layout for App\Exports\TableExport (dompdf: simple CSS, no flexbox or grid). --}}
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>{{ $title }}</title>
    <style>
        @page { margin: 24px 28px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #111; }
        h1 { font-size: 15px; margin: 0 0 2px; }
        .meta { color: #555; margin-bottom: 10px; }
        .meta span { margin-right: 12px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #ccc; padding: 4px 6px; text-align: left; vertical-align: top; }
        th { background: #f0f0f0; font-weight: bold; }
        tr:nth-child(even) td { background: #fafafa; }
        thead { display: table-header-group; }
        .note { margin-top: 8px; color: #a15c00; }
        .empty { text-align: center; color: #777; padding: 16px; }
    </style>
</head>
<body>
    <h1>{{ $title }}</h1>
    <div class="meta">
        <span>{{ config('app.name') }}</span>
        <span>Dicetak {{ $generatedAt->format('d/m/Y H:i') }}</span>
        <span>{{ number_format($total, 0, ',', '.') }} baris</span>
    </div>
    @if (! empty($filters))
        <div class="meta">
            Filter:
            @foreach ($filters as $label => $value)
                <span>{{ $label }}: {{ $value }}</span>
            @endforeach
        </div>
    @endif

    <table>
        <thead>
            <tr>
                <th style="width: 24px">No</th>
                @foreach ($headings as $heading)
                    <th>{{ $heading }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $index => $row)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    @foreach ($row as $cell)
                        <td>{{ $cell }}</td>
                    @endforeach
                </tr>
            @empty
                <tr><td class="empty" colspan="{{ count($headings) + 1 }}">Tidak ada data.</td></tr>
            @endforelse
        </tbody>
    </table>

    @if ($truncated)
        <p class="note">
            Hanya {{ number_format($rows->count(), 0, ',', '.') }} baris pertama yang ditampilkan.
            Gunakan ekspor Excel untuk data lengkap.
        </p>
    @endif
</body>
</html>
