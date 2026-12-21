import { RefreshCw } from 'lucide-react';

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right'
};

/**
 * Config-driven dark SaaS DataTable supporting custom cell renderers, alignment,
 * loading/empty states, row click handlers, and an optional footer slot.
 */
export default function DataTable({
  columns = [],
  data = [],
  keyExtractor = (row, idx) => row?.id ?? idx,
  isLoading = false,
  loadingMessage = 'Loading records...',
  emptyMessage = 'No records found',
  emptySubMessage = '',
  onRowClick = null,
  compact = true,
  footer = null,
  tableWrapperRef = null,
  className = ''
}) {
  const rowPad = compact ? 'py-2.5' : 'py-3.5';

  return (
    <div
      className={`bg-[#141B2A] border border-[#1F2A3F] rounded-xl overflow-hidden flex-1 min-h-0 flex flex-col ${className}`}
    >
      <div
        ref={tableWrapperRef}
        className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar"
      >
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#0F1521]/95 backdrop-blur-sm">
            <tr className="text-[#64748B] text-[10px] uppercase font-semibold tracking-wider border-b border-[#1F2A3F]">
              {columns.map((col) => {
                const alignCls = ALIGN_CLASSES[col.align || 'left'] || 'text-left';
                return (
                  <th
                    key={col.key}
                    className={`px-3 py-3 whitespace-nowrap ${alignCls} ${col.headerClassName || ''}`}
                  >
                    {col.header}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#1F2A3F] text-xs">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length || 1} className="px-6 py-14 text-center text-[#94A3B8]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-[#3B82F6]" />
                    <span className="text-xs font-medium">{loadingMessage}</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1} className="px-6 py-14 text-center text-[#64748B]">
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="text-sm font-semibold text-[#CBD5E1]">{emptyMessage}</span>
                    {emptySubMessage && (
                      <p className="text-xs text-[#64748B]">{emptySubMessage}</p>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={keyExtractor(row, rowIndex)}
                  onClick={onRowClick ? () => onRowClick(row, rowIndex) : undefined}
                  className={`hover:bg-[#1A2234]/50 transition-colors duration-150 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col) => {
                    const alignCls = ALIGN_CLASSES[col.align || 'left'] || 'text-left';
                    const cellContent = col.render
                      ? col.render(row, rowIndex, data.length)
                      : row?.[col.key];
                    return (
                      <td
                        key={col.key}
                        className={`px-3 ${rowPad} align-middle ${alignCls} ${col.className || ''}`}
                      >
                        {cellContent}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer}
    </div>
  );
}
