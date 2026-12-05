<?php

namespace App\Exports;

use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use Symfony\Component\HttpFoundation\Response;

/**
 * A list exported as Excel (.xlsx) or PDF with the same columns and rows. A module
 * extends it with headings() and map(), and the controller passes the same query
 * the list page uses, so the file matches the filters on screen:
 *
 *   return (new UsersExport($query, $summary))->download($format, 'pengguna');
 *
 * Excel reads the query in chunks. PDF rendering (dompdf) is slow and memory hungry on
 * shared hosting, so it stops at MAX_PDF_ROWS and says so in the file: use Excel for more.
 *
 * @template TModel of \Illuminate\Database\Eloquent\Model
 */
abstract class TableExport implements FromQuery, ShouldAutoSize, WithHeadings, WithMapping, WithStyles, WithTitle
{
    public const FORMATS = ['xlsx', 'pdf'];

    public const MAX_PDF_ROWS = 1000;

    /**
     * @param  Builder<TModel>  $query
     * @param  array<string, string>  $filters  active filters as label => value, printed in the PDF header
     */
    public function __construct(
        protected Builder $query,
        protected array $filters = [],
    ) {}

    /** Sheet and document title, e.g. "Daftar Pengguna". */
    abstract public function title(): string;

    /** @return list<string> */
    abstract public function headings(): array;

    /**
     * @param  TModel  $row
     * @return list<string|int|float|null>
     */
    abstract public function map($row): array;

    /** PDF page orientation; wide tables can use "landscape". */
    public function orientation(): string
    {
        return 'portrait';
    }

    /** @return Builder<TModel> */
    public function query(): Builder
    {
        return $this->query;
    }

    /** @return array<int|string, mixed> */
    public function styles(Worksheet $sheet): array
    {
        return [1 => ['font' => ['bold' => true]]];
    }

    /** @param 'xlsx'|'pdf' $format */
    public function download(string $format, string $basename): Response
    {
        $filename = Str::slug($basename).'-'.now()->format('Ymd-His').'.'.$format;

        if ($format === 'pdf') {
            return $this->pdf()->download($filename);
        }

        return Excel::download($this, $filename, \Maatwebsite\Excel\Excel::XLSX);
    }

    public function pdf(): \Barryvdh\DomPDF\PDF
    {
        $total = (clone $this->query)->toBase()->getCountForPagination();
        $rows = (clone $this->query)->limit(self::MAX_PDF_ROWS)->get()->map(fn ($row) => $this->map($row));

        return Pdf::loadView('exports.table', [
            'title' => $this->title(),
            'headings' => $this->headings(),
            'rows' => $rows,
            'filters' => $this->filters,
            'total' => $total,
            'truncated' => $total > $rows->count(),
            'generatedAt' => now(),
        ])
            ->setPaper('a4', $this->orientation())
            // Embed only the glyphs used: ~30 KB instead of the whole DejaVu font (~850 KB).
            ->setOption('isFontSubsettingEnabled', true);
    }
}
