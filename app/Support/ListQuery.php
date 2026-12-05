<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * The list query params every index page shares, read and cleaned once:
 *
 *   ?q=yuri&role=admin,kasir&date_from=2026-01-01&date_to=2026-01-31&sort=-created_at&page=2&per_page=20
 *
 * Unknown sort columns, filter values, page sizes and malformed dates are dropped
 * rather than rejected, so an old bookmark still opens. `toArray()` is what the
 * controller sends back as the `filters` prop (the frontend's useTableQuery reads it).
 *
 *   $list = ListQuery::fromRequest($request,
 *       sortable: ['name', 'created_at'],
 *       filters: ['role' => UserRole::values(), 'status' => ['active', 'inactive']],
 *       defaultSort: '-created_at',
 *   );
 */
final class ListQuery
{
    public const PAGE_SIZES = [10, 20, 50, 100];

    public const DEFAULT_PAGE_SIZE = 10;

    /**
     * @param  array<string, list<string>>  $filters  selected values per filter key
     */
    private function __construct(
        public readonly string $search,
        public readonly array $filters,
        public readonly ?string $dateFrom,
        public readonly ?string $dateTo,
        public readonly string $sortColumn,
        public readonly string $sortDirection,
        public readonly int $perPage,
        private readonly string $defaultSort,
    ) {}

    /**
     * @param  list<string>  $sortable  columns the user may sort by
     * @param  array<string, list<string>>  $filters  filter key => allowed values
     * @param  string  $defaultSort  e.g. "-created_at"; its column needn't be in $sortable
     */
    public static function fromRequest(
        Request $request,
        array $sortable,
        array $filters = [],
        string $defaultSort = '-created_at',
    ): self {
        $selected = [];
        foreach ($filters as $key => $allowed) {
            $values = array_values(array_intersect(self::split($request->query($key)), $allowed));
            if ($values !== []) {
                $selected[$key] = $values;
            }
        }

        $dateFrom = self::date($request->query('date_from'));
        $dateTo = self::date($request->query('date_to'));
        if ($dateFrom !== null && $dateTo !== null && $dateFrom > $dateTo) {
            [$dateFrom, $dateTo] = [$dateTo, $dateFrom];
        }

        $sort = is_string($request->query('sort')) ? $request->query('sort') : '';
        $column = ltrim($sort, '-');
        if ($sort === '' || ! in_array($column, $sortable, true)) {
            $sort = $defaultSort;
            $column = ltrim($sort, '-');
        }

        $perPage = (int) $request->query('per_page', self::DEFAULT_PAGE_SIZE);

        return new self(
            search: mb_substr(trim(is_string($request->query('q')) ? $request->query('q') : ''), 0, 100),
            filters: $selected,
            dateFrom: $dateFrom,
            dateTo: $dateTo,
            sortColumn: $column,
            sortDirection: str_starts_with($sort, '-') ? 'desc' : 'asc',
            perPage: in_array($perPage, self::PAGE_SIZES, true) ? $perPage : self::DEFAULT_PAGE_SIZE,
            defaultSort: $defaultSort,
        );
    }

    /** @return list<string> */
    public function filter(string $key): array
    {
        return $this->filters[$key] ?? [];
    }

    /**
     * `where (a like %q% or b like %q%)` over the given columns. Use "relation.column"
     * for a related model's column.
     *
     * @param  list<string>  $columns
     */
    public function applySearch(Builder $query, array $columns): void
    {
        if ($this->search === '') {
            return;
        }

        $term = '%'.addcslashes($this->search, '%_\\').'%';

        $query->where(function (Builder $query) use ($columns, $term) {
            foreach ($columns as $column) {
                if (str_contains($column, '.')) {
                    [$relation, $field] = explode('.', $column, 2);
                    $query->orWhereHas($relation, fn (Builder $related) => $related->where($field, 'like', $term));
                } else {
                    $query->orWhere($column, 'like', $term);
                }
            }
        });
    }

    /** Inclusive date range on a datetime column, in the app's time zone. */
    public function applyDateRange(Builder $query, string $column = 'created_at'): void
    {
        if ($this->dateFrom !== null) {
            $query->where($column, '>=', Carbon::parse($this->dateFrom)->startOfDay());
        }
        if ($this->dateTo !== null) {
            $query->where($column, '<=', Carbon::parse($this->dateTo)->endOfDay());
        }
    }

    /** Sorts by the chosen column, then by id so rows with equal values keep a stable order. */
    public function applySort(Builder $query): void
    {
        $query->orderBy($this->sortColumn, $this->sortDirection);

        if ($this->sortColumn !== 'id') {
            $query->orderBy('id', $this->sortDirection);
        }
    }

    /**
     * The applied query, for the page's `filters` prop and for export file headers.
     *
     * @return array<string, string|int>
     */
    public function toArray(?int $page = null): array
    {
        $sort = ($this->sortDirection === 'desc' ? '-' : '').$this->sortColumn;

        return array_filter([
            'q' => $this->search,
            ...array_map(fn (array $values) => implode(',', $values), $this->filters),
            'date_from' => $this->dateFrom,
            'date_to' => $this->dateTo,
            'sort' => $sort !== $this->defaultSort ? $sort : null,
            'per_page' => $this->perPage !== self::DEFAULT_PAGE_SIZE ? $this->perPage : null,
            'page' => $page !== null && $page > 1 ? $page : null,
        ], fn ($value) => $value !== null && $value !== '');
    }

    /**
     * Active filters as readable "label => value" pairs, for the header of an export:
     *
     *   $list->describe(['role' => 'Peran'], ['role' => ['admin' => 'Admin']], 'Dibuat')
     *   // ['Pencarian' => '"yuri"', 'Peran' => 'Admin', 'Dibuat' => '01/01/2026 – 31/01/2026']
     *
     * @param  array<string, string>  $labels  filter key => label
     * @param  array<string, array<string, string>>  $valueLabels  filter key => value => label
     * @return array<string, string>
     */
    public function describe(array $labels = [], array $valueLabels = [], string $dateLabel = 'Tanggal'): array
    {
        $summary = [];

        if ($this->search !== '') {
            $summary['Pencarian'] = "\"{$this->search}\"";
        }

        foreach ($this->filters as $key => $values) {
            $summary[$labels[$key] ?? $key] = implode(', ', array_map(
                fn (string $value) => $valueLabels[$key][$value] ?? $value,
                $values,
            ));
        }

        if ($this->dateFrom !== null || $this->dateTo !== null) {
            $format = fn (?string $date) => $date !== null ? Carbon::parse($date)->format('d/m/Y') : '…';
            $summary[$dateLabel] = $format($this->dateFrom).' – '.$format($this->dateTo);
        }

        return $summary;
    }

    /** @return list<string> */
    private static function split(mixed $value): array
    {
        if (! is_string($value) || $value === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $value)), fn ($item) => $item !== ''));
    }

    private static function date(mixed $value): ?string
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        $date = Carbon::createFromFormat('!Y-m-d', $value);

        return $date !== null && $date->format('Y-m-d') === $value ? $value : null;
    }
}
