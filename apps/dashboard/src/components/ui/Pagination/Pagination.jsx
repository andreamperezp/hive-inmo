import React from 'react';
import styles from './Pagination.module.scss';
import Button from '@/components/ui/Button/Button';
import Select from '@/components/ui/Select/Select';
import ArrowLeft from '@/assets/arrow-left.svg?react';
import ArrowRight from '@/assets/arrow-right.svg?react';
import ArrowLeftDouble from '@/assets/arrow-left-double.svg?react';
import ArrowRightDouble from '@/assets/arrow-right-double.svg?react';

const range = (start, end) => {
  const result = [];
  for (let i = start; i <= end; i += 1) result.push(i);
  return result;
};

const ELLIPSIS = '…';

export default function Pagination({
  totalItems,
  pageSize,
  currentPage,
  onPageChange,
  siblingCount = 1,
  className = '',
  showTotals = false,
  itemName = 'Publicaciones',
  pageSizeOptions = [10, 20, 30, 50],
  onPageSizeChange,
}) {  
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const clampedCurrent = Math.min(Math.max(1, currentPage), totalPages);

  const totalPageNumbers = siblingCount * 2 + 5; // first, last, current, 2*siblings, 2*ellipses

  const paginationRange = React.useMemo(() => {
    if (totalPageNumbers >= totalPages) {
      return range(1, totalPages);
    }

    const leftSiblingIndex = Math.max(clampedCurrent - siblingCount, 1);
    const rightSiblingIndex = Math.min(
      clampedCurrent + siblingCount,
      totalPages
    );

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

    const firstPageIndex = 1;
    const lastPageIndex = totalPages;

    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = range(1, leftItemCount);
      return [...leftRange, ELLIPSIS, totalPages];
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = range(totalPages - rightItemCount + 1, totalPages);
      return [firstPageIndex, ELLIPSIS, ...rightRange];
    }

    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = range(leftSiblingIndex, rightSiblingIndex);
      return [firstPageIndex, ELLIPSIS, ...middleRange, ELLIPSIS, lastPageIndex];
    }

    return range(1, totalPages);
  }, [clampedCurrent, siblingCount, totalPages, totalPageNumbers]);

  const isFirst = clampedCurrent === 1;
  const isLast = clampedCurrent === totalPages;

  const handleChange = (page) => {
    if (page < 1 || page > totalPages || page === clampedCurrent) return;
    onPageChange?.(page);
  };

  return (
    <nav className={`${styles.pagination} ${className}`.trim()} aria-label="Pagination">
      <div className={styles.paginationInfo}>
        <span className={styles.pageText}>
          {clampedCurrent} de {totalPages}
        </span>
      </div>
      
      <div className={styles.paginationControls}>
        <Button
        style={{
          height: '28px',
          width: '28px',
          minWidth: '28px',
          borderRadius: '8px',
          padding: '0'
        }}
        onClick={() => handleChange(1)}
        disabled={isFirst}
        aria-label="First page"
        type="button"
        icon={<ArrowLeftDouble className={styles.icon} />}
      />

      <Button
        style={{
          height: '28px',
          width: '28px',
          minWidth: '28px',
          borderRadius: '8px',
          padding: '0'
        }}
        onClick={() => handleChange(clampedCurrent - 1)}
        disabled={isFirst}
        aria-label="Previous page"
        type="button"
        icon={<ArrowLeft className={styles.icon} />}
      />

      <ul className={styles.pages}>
        {paginationRange.map((item, idx) => {
          if (item === ELLIPSIS) {
            return (
              <li key={`dots-${idx}`} className={styles.ellipsis} aria-hidden>
                {ELLIPSIS}
              </li>
            );
          }

          const page = item;
          const isActive = page === clampedCurrent;
          return (
            <li key={page}>
              <Button
                type="button"
                variant={isActive ? 'default' : 'light-blue'}
                 rounded="none"
                style={{
                  height: '28px',
                  width: '28px',
                  minWidth: '28px',
                  borderRadius: '8px',
                  padding: '0'
                }}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleChange(page)}
              >
                {page}
              </Button>
            </li>
          );
        })}
      </ul>

      <Button
        style={{
          height: '28px',
          width: '28px',
          minWidth: '28px',
          borderRadius: '8px',
          padding: '0'
        }}
        onClick={() => handleChange(clampedCurrent + 1)}
        disabled={isLast}
        aria-label="Next page"
        type="button"
        icon={<ArrowRight className={styles.icon} />}
      />

      <Button
        style={{
          height: '28px',
          width: '28px',
          minWidth: '28px',
          borderRadius: '8px',
          padding: '0'
        }}
        onClick={() => handleChange(totalPages)}
        disabled={isLast}
        aria-label="Last page"
        type="button"
        icon={<ArrowRightDouble className={styles.icon} />}
      />
      </div>

      <div className={styles.controls}>
        {showTotals && (
          <span className={styles.totals} aria-live="polite">
            {clampedCurrent} / {totalPages}
          </span>
        )}
        <Select
          value={pageSize}
          onChange={(val) => onPageSizeChange?.(Number(val))}
          options={pageSizeOptions.map(n => ({ value: n, label: String(n) }))}
          placeholder={String(pageSize)}
          truncate
          variant="blue"
          style={{
            maxWidth: '100px'
          }}
        />

        <span className={styles.totals}>{itemName} por página</span>

      </div>
    </nav>
  );
}


