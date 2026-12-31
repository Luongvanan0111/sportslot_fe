import { useState, useEffect, useCallback, useRef } from 'react';
import { termService } from '../../services/term.service';
import {
  IconSearch,
  IconPlus,
  IconMoreVertical,
  IconEye,
  IconEdit,
  IconRocket,
  IconTrash,
  IconX,
  IconUsers,
  IconAlertCircle,
} from '../../components/icons';

const PAGE_SIZE = 20;

const ACTIVE_STATUS_STYLE = {
  label: 'Active',
  color: '#059669',
  bg: '#ecfdf5',
  border: '#bbf7d0',
  dot: '#059669',
};

const INACTIVE_STATUS_STYLE = {
  label: 'Inactive',
  color: '#64748b',
  bg: '#f8fafc',
  border: '#e2e8f0',
  dot: '#64748b',
};

const normalizeTitle = (raw) => String(raw || '').trim().replace(/\s+/g, ' ');

const formatDate = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString).slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function TermManagement({ showToast }) {
  const [terms, setTerms] = useState([]);
  const [activeTerm, setActiveTerm] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Floating action dropdown state (viewport-anchored to prevent table clipping)
  const [openMenu, setOpenMenu] = useState(null); // { term, top, left }
  const menuRef = useRef(null);

  // Preview modal state
  const [previewTerm, setPreviewTerm] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Create / Edit modal state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);
  const [titleInput, setTitleInput] = useState('');
  const [effectiveDateInput, setEffectiveDateInput] = useState('');
  const [isActiveInput, setIsActiveInput] = useState(false);
  const [contentInput, setContentInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [duplicateTerm, setDuplicateTerm] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Activate / Delete confirmation modal state
  const [activatingTerm, setActivatingTerm] = useState(null);
  const [isActivating, setIsActivating] = useState(false);
  const [deletingTerm, setDeletingTerm] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 300ms debounced search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextQuery = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== nextQuery) {
          setPage(1);
        }
        return nextQuery;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchTerms = useCallback(
    async ({ targetPage = page, query = debouncedSearch, showLoader = false } = {}) => {
      if (showLoader) setLoading(true);
      setLoadError('');
      try {
        const res = await termService.getTerms({
          q: query || undefined,
          page: targetPage,
          size: PAGE_SIZE,
        });
        const pageData = res?.data;
        const items = Array.isArray(pageData?.items)
          ? pageData.items
          : Array.isArray(pageData)
            ? pageData
            : [];
        const totalItems = typeof pageData?.total === 'number' ? pageData.total : items.length;
        const computedTotalPages =
          typeof pageData?.total_pages === 'number'
            ? Math.max(1, pageData.total_pages)
            : Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

        if (targetPage > computedTotalPages && computedTotalPages >= 1) {
          setPage(computedTotalPages);
          return;
        }

        setTerms(items);
        setTotal(totalItems);
        setTotalPages(computedTotalPages);
        if (!query && targetPage === 1) {
          setActiveTerm(items.find((item) => item.is_active) || null);
        }
      } catch (err) {
        const msg = err.message || 'Failed to load terms of service.';
        setLoadError(msg);
        if (showToast) showToast(msg, 'danger');
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, showToast]
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await termService.getTerms({
          q: debouncedSearch || undefined,
          page,
          size: PAGE_SIZE,
        });
        if (cancelled) return;
        const pageData = res?.data;
        const items = Array.isArray(pageData?.items)
          ? pageData.items
          : Array.isArray(pageData)
            ? pageData
            : [];
        const totalItems = typeof pageData?.total === 'number' ? pageData.total : items.length;
        const computedTotalPages =
          typeof pageData?.total_pages === 'number'
            ? Math.max(1, pageData.total_pages)
            : Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

        setTerms(items);
        setTotal(totalItems);
        setTotalPages(computedTotalPages);
        if (!debouncedSearch && page === 1) {
          setActiveTerm(items.find((item) => item.is_active) || null);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err.message || 'Failed to load terms of service.';
        setLoadError(msg);
        if (showToast) showToast(msg, 'danger');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, showToast]);

  // Close action dropdown on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!openMenu) return;

    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    const handleClose = () => setOpenMenu(null);

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [openMenu]);

  const currentActiveTerm = terms.find((item) => item.is_active) || activeTerm;

  const handleToggleMenu = (event, term) => {
    event.stopPropagation();
    if (openMenu && openMenu.term.id === term.id) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 192;
    const estimatedHeight = term.is_active ? 96 : 176;
    const openUpward = rect.bottom + estimatedHeight + 12 > window.innerHeight;

    setOpenMenu({
      term,
      top: openUpward ? Math.max(12, rect.top - estimatedHeight - 6) : rect.bottom + 6,
      left: Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12)),
    });
  };

  const handleOpenPreview = async (term) => {
    setOpenMenu(null);
    setPreviewTerm(term);
    setLoadingPreview(true);
    try {
      const res = await termService.getTermDetail(term.id);
      if (res?.data) {
        setPreviewTerm(res.data);
      }
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to load term details.', 'danger');
    } finally {
      setLoadingPreview(false);
    }
  };

  const openCreateModal = () => {
    setEditingTerm(null);
    setTitleInput('');
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    setEffectiveDateInput(formatDate(tomorrow.toISOString()));
    setIsActiveInput(false);
    setContentInput('');
    setFieldErrors({});
    setDuplicateTerm(null);
    setFormModalOpen(true);
  };

  const openEditModal = (term) => {
    setOpenMenu(null);
    setEditingTerm(term);
    setTitleInput(term.title || '');
    setEffectiveDateInput(formatDate(term.effective_at));
    setIsActiveInput(Boolean(term.is_active));
    setContentInput(term.content || '');
    setFieldErrors({});
    setDuplicateTerm(null);
    setFormModalOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormModalOpen(false);
    setEditingTerm(null);
    setFieldErrors({});
    setDuplicateTerm(null);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    const errors = {};
    const trimmedTitle = normalizeTitle(titleInput);
    const trimmedContent = contentInput.trim();

    if (!trimmedTitle) errors.title = 'Please enter a term title.';
    if (!effectiveDateInput) errors.effective_at = 'Please select an effective date.';
    if (!trimmedContent) errors.content = 'Please enter the term document content.';

    const matchedExisting = trimmedTitle
      ? terms.find(
          (t) =>
            normalizeTitle(t.title).toLowerCase() === trimmedTitle.toLowerCase() &&
            (!editingTerm || t.id !== editingTerm.id)
        )
      : null;

    if (matchedExisting) {
      errors.title =
        'A term with this title already exists. Please edit the existing term instead.';
      setDuplicateTerm(matchedExisting);
    } else {
      setDuplicateTerm(null);
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      title: trimmedTitle,
      content: trimmedContent,
      effective_at: `${effectiveDateInput}T00:00:00+07:00`,
      is_active: editingTerm?.is_active ? true : isActiveInput,
    };

    try {
      if (editingTerm) {
        const res = await termService.updateTerm(editingTerm.id, payload);
        if (res?.data?.is_active) {
          setActiveTerm(res.data);
        }
        if (showToast) {
          showToast(res?.message || 'Term updated successfully', 'success');
        }
      } else {
        const res = await termService.createTerm(payload);
        if (res?.data?.is_active) {
          setActiveTerm(res.data);
        }
        if (showToast) {
          showToast(res?.message || 'Term created successfully', 'success');
        }
      }
      setFormModalOpen(false);
      setEditingTerm(null);
      setDuplicateTerm(null);
      await fetchTerms({ targetPage: editingTerm ? page : 1, query: debouncedSearch });
      if (!editingTerm && page !== 1) {
        setPage(1);
      }
    } catch (err) {
      const msg = err.message || 'Operation failed.';
      if (err.status === 409) {
        setFieldErrors((prev) => ({ ...prev, title: msg }));
      }
      if (showToast) showToast(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmActivate = async () => {
    if (!activatingTerm || isActivating) return;
    setIsActivating(true);
    try {
      const res = await termService.activateTerm(activatingTerm.id);
      if (res?.data) {
        setActiveTerm(res.data);
      }
      if (showToast) {
        showToast(res?.message || 'Term activated successfully', 'success');
      }
      setActivatingTerm(null);
      await fetchTerms({ targetPage: page, query: debouncedSearch });
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to activate term.', 'danger');
      setActivatingTerm(null);
    } finally {
      setIsActivating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTerm || isDeleting) return;
    setIsDeleting(true);
    try {
      const res = await termService.deleteTerm(deletingTerm.id);
      if (showToast) {
        showToast(res?.message || 'Term deleted successfully', 'success');
      }
      setDeletingTerm(null);
      await fetchTerms({ targetPage: page, query: debouncedSearch });
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to delete term.', 'danger');
      setDeletingTerm(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderStatusBadge = (isActive) => {
    const cfg = isActive ? ACTIVE_STATUS_STYLE : INACTIVE_STATUS_STYLE;
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 10px',
          borderRadius: '999px',
          fontSize: '12px',
          fontWeight: '600',
          color: cfg.color,
          backgroundColor: cfg.bg,
          border: `1px solid ${cfg.border}`,
          whiteSpace: 'nowrap',
        }}
      >
        <span
          style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            backgroundColor: cfg.dot,
            flexShrink: 0,
          }}
        />
        {cfg.label}
      </span>
    );
  };

  if (loading && terms.length === 0 && !debouncedSearch) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '64px 24px',
          textAlign: 'center',
        }}
      >
        <div
          className="animate-spin"
          style={{
            width: '32px',
            height: '32px',
            border: '3px solid #e2e8f0',
            borderTopColor: '#059669',
            borderRadius: '50%',
            margin: '0 auto 14px auto',
          }}
        />
        <div style={{ fontSize: '14px', color: '#64748b' }}>
          Loading terms of service...
        </div>
      </div>
    );
  }

  if (loadError && terms.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #fecaca',
          padding: '40px 24px',
          textAlign: 'center',
        }}
      >
        <IconAlertCircle size={40} color="#ef4444" style={{ marginBottom: '12px' }} />
        <div
          style={{
            fontSize: '15px',
            fontWeight: '600',
            color: '#0f172a',
            marginBottom: '6px',
          }}
        >
          Failed to load terms of service
        </div>
        <div style={{ fontSize: '13.5px', color: '#ef4444', marginBottom: '18px' }}>
          {loadError}
        </div>
        <button
          type="button"
          onClick={() => fetchTerms({ targetPage: page, query: debouncedSearch, showLoader: true })}
          style={{
            backgroundColor: '#059669',
            color: '#ffffff',
            padding: '9px 18px',
            borderRadius: '8px',
            fontSize: '13.5px',
            fontWeight: '600',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const otherActiveTermInForm =
    currentActiveTerm && (!editingTerm || currentActiveTerm.id !== editingTerm.id)
      ? currentActiveTerm
      : null;

  const otherActiveTermForActivate =
    activatingTerm && currentActiveTerm && currentActiveTerm.id !== activatingTerm.id
      ? currentActiveTerm
      : null;

  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(page * PAGE_SIZE, total);

  return (
    <div>
      {/* Header Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '22px',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '380px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: '12px',
              color: '#94a3b8',
              display: 'flex',
              pointerEvents: 'none',
            }}
          >
            <IconSearch size={17} />
          </span>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by term title..."
            style={{
              width: '100%',
              height: '40px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              paddingLeft: '38px',
              paddingRight: '12px',
              fontSize: '13.5px',
              color: '#0f172a',
              outline: 'none',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#059669')}
            onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
          />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            height: '40px',
            padding: '0 18px',
            backgroundColor: '#059669',
            color: '#ffffff',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 1px 2px rgba(5, 150, 105, 0.25)',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#047857')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#059669')}
        >
          <IconPlus size={17} />
          Create New Term
        </button>
      </div>

      {/* Terms Table (4 columns: Term Title, Effective Date, Status, Actions) */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden',
          opacity: loading ? 0.65 : 1,
          transition: 'opacity 0.15s ease',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                <th
                  style={{
                    padding: '13px 20px',
                    fontSize: '12px',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px',
                    color: '#64748b',
                  }}
                >
                  Term Title
                </th>
                <th
                  style={{
                    width: '140px',
                    padding: '13px 20px',
                    fontSize: '12px',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px',
                    color: '#64748b',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Effective Date
                </th>
                <th
                  style={{
                    width: '150px',
                    padding: '13px 20px',
                    fontSize: '12px',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px',
                    color: '#64748b',
                  }}
                >
                  Status
                </th>
                <th
                  style={{
                    width: '70px',
                    padding: '13px 16px',
                    fontSize: '12px',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px',
                    color: '#64748b',
                    textAlign: 'center',
                  }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {terms.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    style={{
                      padding: '48px 24px',
                      textAlign: 'center',
                      color: '#64748b',
                      fontSize: '14px',
                    }}
                  >
                    {debouncedSearch
                      ? `No terms of service found matching "${debouncedSearch}".`
                      : 'No terms of service have been created yet.'}
                  </td>
                </tr>
              ) : (
                terms.map((term, index) => {
                  const isLast = index === terms.length - 1;
                  const isMenuActive = openMenu && openMenu.term.id === term.id;
                  return (
                    <tr
                      key={term.id}
                      style={{
                        borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                        transition: 'background-color 0.12s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <td style={{ padding: '16px 20px', verticalAlign: 'middle' }}>
                        <div
                          style={{
                            fontSize: '14px',
                            fontWeight: '600',
                            color: '#0f172a',
                            marginBottom: '4px',
                            lineHeight: 1.4,
                          }}
                        >
                          {term.title}
                        </div>
                        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                          Created: {formatDate(term.created_at)}
                        </div>
                      </td>

                      <td
                        style={{
                          padding: '16px 20px',
                          verticalAlign: 'middle',
                          fontSize: '13.5px',
                          fontWeight: '500',
                          color: '#334155',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatDate(term.effective_at)}
                      </td>

                      <td style={{ padding: '16px 20px', verticalAlign: 'middle' }}>
                        {renderStatusBadge(term.is_active)}
                      </td>

                      <td
                        style={{
                          padding: '16px 16px',
                          verticalAlign: 'middle',
                          textAlign: 'center',
                        }}
                      >
                        <button
                          type="button"
                          onClick={(e) => handleToggleMenu(e, term)}
                          aria-label={`Actions for ${term.title}`}
                          aria-expanded={Boolean(isMenuActive)}
                          style={{
                            width: '34px',
                            height: '34px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '8px',
                            color: isMenuActive ? '#0f172a' : '#64748b',
                            backgroundColor: isMenuActive ? '#e2e8f0' : 'transparent',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            if (!isMenuActive) {
                              e.currentTarget.style.backgroundColor = '#f1f5f9';
                              e.currentTarget.style.color = '#0f172a';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isMenuActive) {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = '#64748b';
                            }
                          }}
                        >
                          <IconMoreVertical size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              fontSize: '13px',
              color: '#64748b',
            }}
          >
            <span>
              Showing {startIndex}–{endIndex} of {total} terms
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: page <= 1 ? '#94a3b8' : '#0f172a',
                  fontSize: '12.5px',
                  fontWeight: '600',
                  cursor: page <= 1 || loading ? 'not-allowed' : 'pointer',
                }}
              >
                Previous
              </button>
              <span style={{ fontWeight: '600', color: '#0f172a' }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: page >= totalPages ? '#94a3b8' : '#0f172a',
                  fontSize: '12.5px',
                  fontWeight: '600',
                  cursor: page >= totalPages || loading ? 'not-allowed' : 'pointer',
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating 3-Dot Action Dropdown Menu */}
      {openMenu && (
        <div
          ref={menuRef}
          role="menu"
          style={{
            position: 'fixed',
            top: `${openMenu.top}px`,
            left: `${openMenu.left}px`,
            width: '192px',
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.16)',
            padding: '6px',
            zIndex: 900,
          }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => handleOpenPreview(openMenu.term)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '9px 10px',
              borderRadius: '6px',
              fontSize: '13.5px',
              fontWeight: '500',
              color: '#0f172a',
              textAlign: 'left',
              transition: 'background-color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <IconEye size={16} color="#64748b" />
            View Document
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => openEditModal(openMenu.term)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '9px 10px',
              borderRadius: '6px',
              fontSize: '13.5px',
              fontWeight: '500',
              color: '#0f172a',
              textAlign: 'left',
              transition: 'background-color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <IconEdit size={16} color="#64748b" />
            Edit
          </button>

          {!openMenu.term.is_active && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActivatingTerm(openMenu.term);
                  setOpenMenu(null);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '9px 10px',
                  borderRadius: '6px',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  color: '#0284c7',
                  textAlign: 'left',
                  transition: 'background-color 0.12s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f9ff')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <IconRocket size={16} color="#0284c7" />
                Activate
              </button>

              <div
                style={{
                  height: '1px',
                  backgroundColor: '#f1f5f9',
                  margin: '4px 6px',
                }}
              />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setDeletingTerm(openMenu.term);
                  setOpenMenu(null);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '9px 10px',
                  borderRadius: '6px',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  color: '#ef4444',
                  textAlign: 'left',
                  transition: 'background-color 0.12s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fef2f2')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <IconTrash size={16} color="#ef4444" />
                Delete Term
              </button>
            </>
          )}
        </div>
      )}

      {/* PREVIEW DOCUMENT MODAL (acceptances_count shown ONLY in footer) */}
      {previewTerm && (
        <div
          onClick={() => setPreviewTerm(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '85vh',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginBottom: '6px',
                  }}
                >
                  {renderStatusBadge(previewTerm.is_active)}
                  <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                    Effective: {formatDate(previewTerm.effective_at)}
                  </span>
                </div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '17px',
                    fontWeight: '700',
                    color: '#0f172a',
                    lineHeight: 1.35,
                  }}
                >
                  {previewTerm.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setPreviewTerm(null)}
                aria-label="Close document preview"
                style={{ color: '#64748b', display: 'flex', padding: '4px', flexShrink: 0 }}
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Scrollable Document Body */}
            <div
              style={{
                padding: '22px 24px',
                overflowY: 'auto',
                flex: 1,
                fontSize: '14px',
                color: '#334155',
                lineHeight: 1.7,
                whiteSpace: 'pre-wrap',
                backgroundColor: '#ffffff',
                opacity: loadingPreview ? 0.7 : 1,
              }}
            >
              {previewTerm.content || 'No document content available.'}
            </div>

            {/* Modal Footer with acceptances_count */}
            <div
              style={{
                padding: '14px 24px',
                borderTop: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#475569',
                }}
              >
                <IconUsers size={16} color="#64748b" />
                <span>
                  {(previewTerm.acceptances_count ?? 0).toLocaleString()}{' '}
                  {(previewTerm.acceptances_count ?? 0) === 1
                    ? 'user acceptance'
                    : 'user acceptances'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPreviewTerm(null)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  fontSize: '13.5px',
                  fontWeight: '600',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT TERM MODAL */}
      {formModalOpen && (
        <div
          onClick={closeFormModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '90vh',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '16.5px', fontWeight: '700', color: '#0f172a' }}>
                {editingTerm ? 'Edit Term' : 'Create New Term'}
              </h3>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="Close modal"
                style={{ color: '#64748b', display: 'flex', padding: '4px' }}
              >
                <IconX size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitForm}
              style={{
                padding: '20px 22px',
                overflowY: 'auto',
              }}
            >
              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="term-title-input"
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0f172a',
                    marginBottom: '6px',
                  }}
                >
                  Term Title <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  id="term-title-input"
                  type="text"
                  value={titleInput}
                  onChange={(e) => {
                    setTitleInput(e.target.value);
                    if (fieldErrors.title) {
                      setFieldErrors((prev) => ({ ...prev, title: '' }));
                    }
                    if (duplicateTerm) {
                      setDuplicateTerm(null);
                    }
                  }}
                  placeholder="e.g. SportSlot Terms of Service & Cancellation Policy"
                  disabled={submitting}
                  autoFocus
                  style={{
                    width: '100%',
                    height: '40px',
                    border: `1px solid ${fieldErrors.title ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '8px',
                    padding: '0 12px',
                    fontSize: '14px',
                    color: '#0f172a',
                    outline: 'none',
                  }}
                  onFocus={(e) => {
                    if (!fieldErrors.title) e.target.style.borderColor = '#059669';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = fieldErrors.title ? '#ef4444' : '#e2e8f0';
                  }}
                />
                {fieldErrors.title && (
                  <div
                    style={{
                      fontSize: '12px',
                      color: '#ef4444',
                      marginTop: '6px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span>{fieldErrors.title}</span>
                    {duplicateTerm && (
                      <button
                        type="button"
                        onClick={() => openEditModal(duplicateTerm)}
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#0284c7',
                          textDecoration: 'underline',
                          padding: 0,
                        }}
                      >
                        Edit existing term
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '14px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <label
                    htmlFor="term-effective-date-input"
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#0f172a',
                      marginBottom: '6px',
                    }}
                  >
                    Effective Date <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="term-effective-date-input"
                    type="date"
                    value={effectiveDateInput}
                    onChange={(e) => {
                      setEffectiveDateInput(e.target.value);
                      if (fieldErrors.effective_at) {
                        setFieldErrors((prev) => ({ ...prev, effective_at: '' }));
                      }
                    }}
                    disabled={submitting}
                    style={{
                      width: '100%',
                      height: '40px',
                      border: `1px solid ${fieldErrors.effective_at ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '8px',
                      padding: '0 12px',
                      fontSize: '14px',
                      color: '#0f172a',
                      outline: 'none',
                    }}
                    onFocus={(e) => {
                      if (!fieldErrors.effective_at) e.target.style.borderColor = '#059669';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = fieldErrors.effective_at ? '#ef4444' : '#e2e8f0';
                    }}
                  />
                  {fieldErrors.effective_at && (
                    <div style={{ fontSize: '12px', color: '#ef4444', marginTop: '5px' }}>
                      {fieldErrors.effective_at}
                    </div>
                  )}
                </div>

                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#0f172a',
                      marginBottom: '6px',
                    }}
                  >
                    Status
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Term status"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '8px',
                      height: '40px',
                    }}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={!isActiveInput}
                      disabled={submitting || Boolean(editingTerm?.is_active)}
                      onClick={() => {
                        if (!editingTerm?.is_active) setIsActiveInput(false);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '7px',
                        borderRadius: '8px',
                        fontSize: '13.5px',
                        fontWeight: '600',
                        border: !isActiveInput ? '1.5px solid #475569' : '1px solid #e2e8f0',
                        backgroundColor: !isActiveInput ? '#f1f5f9' : '#ffffff',
                        color: !isActiveInput ? '#0f172a' : '#64748b',
                        opacity: editingTerm?.is_active ? 0.5 : 1,
                        transition: 'all 0.12s ease',
                        cursor:
                          submitting || editingTerm?.is_active ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: '#64748b',
                        }}
                      />
                      Inactive
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={isActiveInput}
                      disabled={submitting}
                      onClick={() => setIsActiveInput(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '7px',
                        borderRadius: '8px',
                        fontSize: '13.5px',
                        fontWeight: '600',
                        border: isActiveInput ? '1.5px solid #059669' : '1px solid #e2e8f0',
                        backgroundColor: isActiveInput ? '#ecfdf5' : '#ffffff',
                        color: isActiveInput ? '#059669' : '#64748b',
                        transition: 'all 0.12s ease',
                        cursor: submitting ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: '#059669',
                        }}
                      />
                      Active
                    </button>
                  </div>
                </div>
              </div>

              {editingTerm?.is_active && (
                <div
                  style={{
                    marginBottom: '16px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    fontSize: '12.5px',
                    color: '#475569',
                    lineHeight: 1.5,
                  }}
                >
                  This term is currently <strong>Active</strong> and cannot be turned off directly.
                  Activate another term to replace it.
                </div>
              )}

              {isActiveInput && otherActiveTermInForm && (
                <div
                  style={{
                    marginBottom: '16px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    fontSize: '12.5px',
                    color: '#0369a1',
                    lineHeight: 1.5,
                  }}
                >
                  Setting this term to <strong>Active</strong> will automatically switch the
                  currently active term (<strong>{otherActiveTermInForm.title}</strong>) to{' '}
                  <strong>Inactive</strong>.
                </div>
              )}

              <div style={{ marginBottom: '22px' }}>
                <label
                  htmlFor="term-content-input"
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0f172a',
                    marginBottom: '6px',
                  }}
                >
                  Document Content <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  id="term-content-input"
                  rows={8}
                  value={contentInput}
                  onChange={(e) => {
                    setContentInput(e.target.value);
                    if (fieldErrors.content) {
                      setFieldErrors((prev) => ({ ...prev, content: '' }));
                    }
                  }}
                  placeholder="Enter the full terms of service document text..."
                  disabled={submitting}
                  style={{
                    width: '100%',
                    border: `1px solid ${fieldErrors.content ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13.5px',
                    color: '#0f172a',
                    lineHeight: 1.55,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                  onFocus={(e) => {
                    if (!fieldErrors.content) e.target.style.borderColor = '#059669';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = fieldErrors.content ? '#ef4444' : '#e2e8f0';
                  }}
                />
                {fieldErrors.content && (
                  <div style={{ fontSize: '12px', color: '#ef4444', marginTop: '5px' }}>
                    {fieldErrors.content}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={submitting}
                  style={{
                    height: '38px',
                    padding: '0 16px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    fontSize: '13.5px',
                    fontWeight: '600',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    height: '38px',
                    padding: '0 18px',
                    borderRadius: '8px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    opacity: submitting ? 0.75 : 1,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting
                    ? 'Saving...'
                    : editingTerm
                      ? 'Update Term'
                      : 'Create Term'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTIVATE CONFIRMATION MODAL */}
      {activatingTerm && (
        <div
          onClick={() => !isActivating && setActivatingTerm(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '430px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              padding: '22px',
            }}
          >
            <div style={{ marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '16.5px', fontWeight: '700', color: '#0f172a' }}>
                Activate Term
              </h3>
            </div>

            <p style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: '#64748b', lineHeight: 1.55 }}>
              Are you sure you want to activate{' '}
              <strong style={{ color: '#0f172a' }}>{activatingTerm.title}</strong>?
              {otherActiveTermForActivate ? (
                <>
                  {' '}
                  The currently active term (
                  <strong style={{ color: '#0f172a' }}>{otherActiveTermForActivate.title}</strong>)
                  will automatically switch to{' '}
                  <strong style={{ color: '#0f172a' }}>Inactive</strong>.
                </>
              ) : (
                <>
                  {' '}
                  This term will become the currently{' '}
                  <strong style={{ color: '#0f172a' }}>Active</strong> Terms of Service.
                </>
              )}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setActivatingTerm(null)}
                disabled={isActivating}
                style={{
                  height: '38px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  fontSize: '13.5px',
                  fontWeight: '600',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmActivate}
                disabled={isActivating}
                style={{
                  height: '38px',
                  padding: '0 18px',
                  borderRadius: '8px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  opacity: isActivating ? 0.75 : 1,
                  cursor: isActivating ? 'not-allowed' : 'pointer',
                }}
              >
                {isActivating ? 'Activating...' : 'Activate Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingTerm && (
        <div
          onClick={() => !isDeleting && setDeletingTerm(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              padding: '22px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#fef2f2',
                  color: '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconTrash size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '16.5px', fontWeight: '700', color: '#0f172a' }}>
                Confirm Term Deletion
              </h3>
            </div>

            <p style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: '#64748b', lineHeight: 1.5 }}>
              Are you sure you want to delete{' '}
              <strong style={{ color: '#0f172a' }}>{deletingTerm.title}</strong>? This term will
              be removed from the list.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDeletingTerm(null)}
                disabled={isDeleting}
                style={{
                  height: '38px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  fontSize: '13.5px',
                  fontWeight: '600',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                style={{
                  height: '38px',
                  padding: '0 18px',
                  borderRadius: '8px',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  opacity: isDeleting ? 0.75 : 1,
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete Term'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
