import { useState, useMemo } from 'react';
import {
  AREA_OPTIONS,
  MOCK_HOME_VENUES,
  SORT_OPTIONS,
  SPORT_CATEGORIES,
} from '../../data/homeMockData';
import { termService } from '../../services/term.service';
import { IconFileText, IconMail, IconSearch, IconX } from '../../components/icons';

function formatVnd(amount) {
  return `${Number(amount || 0).toLocaleString('vi-VN')}đ`;
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function PinIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, marginTop: '2px' }}
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export default function HomePage({
  clientUser,
  onNavigate,
  onLogout,
  showToast,
}) {
  const [searchText, setSearchText] = useState('');
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedArea, setSelectedArea] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [sortBy, setSortBy] = useState('recommended');
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [activeTerm, setActiveTerm] = useState(null);
  const [termsLoading, setTermsLoading] = useState(false);

  const filteredVenues = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    const list = MOCK_HOME_VENUES.filter((venue) => {
      const matchSport = selectedSport === 'all' || venue.sport === selectedSport;
      const matchArea = selectedArea === 'all' || venue.city === selectedArea;
      const matchKeyword =
        !keyword ||
        venue.name.toLowerCase().includes(keyword) ||
        venue.address.toLowerCase().includes(keyword) ||
        venue.district.toLowerCase().includes(keyword) ||
        venue.sportLabel.toLowerCase().includes(keyword);
      return matchSport && matchArea && matchKeyword;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.pricePerHour - b.pricePerHour);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.pricePerHour - a.pricePerHour);
    }
    if (sortBy === 'rating_desc') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [searchText, selectedSport, selectedArea, sortBy]);

  const citySummary = useMemo(
    () =>
      AREA_OPTIONS.filter((a) => a.id !== 'all').map((area) => {
        const venuesInCity = MOCK_HOME_VENUES.filter((v) => v.city === area.id);
        const totalCourts = venuesInCity.reduce((sum, v) => sum + v.courtsCount, 0);
        return {
          ...area,
          venueCount: venuesInCity.length,
          totalCourts,
        };
      }),
    []
  );

  const hasFilters =
    selectedSport !== 'all' || selectedArea !== 'all' || Boolean(searchText.trim());

  const handleBookClick = (venue, slot = null) => {
    const slotText = slot ? ` at ${slot} (${selectedDate})` : '';
    if (!clientUser) {
      if (showToast) {
        showToast(
          `Please log in to book ${venue.name}${slotText}.`,
          'info'
        );
      }
      if (onNavigate) {
        onNavigate('/login');
      }
      return;
    }

    if (showToast) {
      showToast(
        `Court booking for ${venue.name}${slotText} will be connected in the Bookings milestone.`,
        'info'
      );
    }
  };

  const handleResetFilters = () => {
    setSearchText('');
    setSelectedSport('all');
    setSelectedArea('all');
    setSortBy('recommended');
  };

  const scrollToVenues = () => {
    const el = document.getElementById('venues-directory');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenTermsModal = async () => {
    setShowTermsModal(true);
    if (activeTerm || termsLoading) return;

    setTermsLoading(true);
    try {
      const res = await termService.getActiveTerm();
      setActiveTerm(res.data || null);
    } catch {
      setActiveTerm({
        title: 'SportSlot Terms of Service',
        content:
          'By using SportSlot, you agree to provide accurate account information, respect venue rules and booking schedules, and keep your login credentials confidential.',
      });
    } finally {
      setTermsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#f8fafc',
        color: '#0f172a',
      }}
    >
      {/* Full-Width Sticky Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          height: '66px',
          width: '100%',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div
          className="home-inner"
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '24px',
          }}
        >
          {/* Left: Brand & Simple Navigation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('/')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: 0,
                color: '#0f172a',
              }}
            >
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '18px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                S
              </span>
              <span
                style={{
                  fontSize: '18px',
                  fontWeight: '700',
                  letterSpacing: '-0.3px',
                }}
              >
                SportSlot
              </span>
            </button>

            <nav
              aria-label="Primary"
              style={{ display: 'flex', alignItems: 'center', gap: '20px' }}
            >
              <button
                type="button"
                onClick={scrollToVenues}
                style={{
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#334155',
                  padding: '6px 2px',
                }}
              >
                Explore courts
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('browse-areas');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                style={{
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#334155',
                  padding: '6px 2px',
                }}
              >
                Cities
              </button>
              {!clientUser && (
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/register')}
                  style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#334155',
                    padding: '6px 2px',
                  }}
                >
                  List your venue
                </button>
              )}
            </nav>
          </div>

          {/* Right: Account / Auth Actions (ZERO Admin links) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {clientUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/account')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#0f172a',
                    fontSize: '13.5px',
                    fontWeight: '600',
                  }}
                >
                  {clientUser.username || 'My Account'}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '13.5px',
                    fontWeight: '600',
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/login')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    color: '#1e293b',
                    fontSize: '14px',
                    fontWeight: '600',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/register')}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontSize: '14px',
                    fontWeight: '600',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#047857';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#059669';
                  }}
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Full-Width Real-Photo Top Banner & Integrated Search Bar */}
      <section
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: '#1e293b',
          backgroundImage:
            'linear-gradient(90deg, rgba(15, 23, 42, 0.84) 0%, rgba(15, 23, 42, 0.68) 55%, rgba(15, 23, 42, 0.56) 100%), url(/images/venues/badminton-2.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: '44px 0 40px 0',
        }}
      >
        <div className="home-inner">
          <div style={{ maxWidth: '720px', marginBottom: '22px' }}>
            <h1
              style={{
                margin: '0 0 8px 0',
                fontSize: 'clamp(26px, 2.6vw, 34px)',
                fontWeight: '700',
                color: '#ffffff',
                letterSpacing: '-0.4px',
                lineHeight: 1.2,
              }}
            >
              Find and book sports courts near you
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: '15px',
                color: '#e2e8f0',
                lineHeight: 1.5,
              }}
            >
              Check open time slots and hourly rates across badminton, pickleball,
              football, tennis, and basketball venues.
            </p>
          </div>

          <form
            className="home-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              scrollToVenues();
            }}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '10px',
              boxShadow: '0 12px 28px -8px rgba(15, 23, 42, 0.35)',
            }}
          >
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <span
                style={{
                  position: 'absolute',
                  left: '12px',
                  color: '#64748b',
                  display: 'flex',
                  pointerEvents: 'none',
                }}
              >
                <IconSearch size={16} />
              </span>
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Venue name, street, or district..."
                aria-label="Search venues"
                style={{
                  width: '100%',
                  height: '44px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  paddingLeft: '36px',
                  paddingRight: '12px',
                  fontSize: '14px',
                  color: '#0f172a',
                  outline: 'none',
                }}
              />
            </div>

            <select
              value={selectedSport}
              onChange={(e) => setSelectedSport(e.target.value)}
              aria-label="Filter by sport"
              style={{
                height: '44px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '0 12px',
                fontSize: '14px',
                color: '#0f172a',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {SPORT_CATEGORIES.map((sport) => (
                <option key={sport.id} value={sport.id}>
                  {sport.label}
                </option>
              ))}
            </select>

            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              aria-label="Filter by city"
              style={{
                height: '44px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '0 12px',
                fontSize: '14px',
                color: '#0f172a',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {AREA_OPTIONS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Select booking date"
              style={{
                height: '44px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '0 12px',
                fontSize: '14px',
                color: '#0f172a',
                outline: 'none',
              }}
            />

            <button
              type="submit"
              style={{
                height: '44px',
                padding: '0 24px',
                borderRadius: '8px',
                backgroundColor: '#059669',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '600',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#047857';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#059669';
              }}
            >
              Search courts
            </button>
          </form>
        </div>
      </section>

      {/* Main Directory Section (Full-Width) */}
      <main
        id="venues-directory"
        className="home-inner"
        style={{
          flex: 1,
          paddingTop: '28px',
          paddingBottom: '48px',
        }}
      >
        {/* Filter Tabs & Sort Toolbar */}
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
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {SPORT_CATEGORIES.map((sport) => {
              const isActive = selectedSport === sport.id;
              return (
                <button
                  key={sport.id}
                  type="button"
                  onClick={() => setSelectedSport(sport.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: isActive ? '600' : '500',
                    backgroundColor: isActive ? '#0f172a' : '#ffffff',
                    color: isActive ? '#ffffff' : '#334155',
                    border: `1px solid ${isActive ? '#0f172a' : '#e2e8f0'}`,
                  }}
                >
                  {sport.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '13.5px', color: '#64748b' }}>
              Showing <strong style={{ color: '#0f172a' }}>{filteredVenues.length}</strong>{' '}
              venue{filteredVenues.length === 1 ? '' : 's'}
            </span>

            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                style={{
                  color: '#059669',
                  fontSize: '13px',
                  fontWeight: '600',
                  padding: 0,
                }}
              >
                Reset filters
              </button>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort venues"
              style={{
                height: '36px',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '0 10px',
                fontSize: '13px',
                color: '#0f172a',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4-Column Responsive Venue Grid */}
        {filteredVenues.length === 0 ? (
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '52px 20px',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                margin: '0 0 12px 0',
                fontSize: '15.5px',
                fontWeight: '600',
                color: '#334155',
              }}
            >
              No sports venues match your filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                fontSize: '13.5px',
                fontWeight: '600',
              }}
            >
              Show all venues
            </button>
          </div>
        ) : (
          <div className="home-venue-grid">
            {filteredVenues.map((venue) => (
              <article key={venue.id} className="home-venue-card">
                {/* Real Venue Photo */}
                <div
                  style={{
                    position: 'relative',
                    aspectRatio: '16 / 10',
                    backgroundColor: '#e2e8f0',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={venue.imageUrl}
                    alt={venue.name}
                    className="home-venue-img"
                    loading="lazy"
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: '10px',
                      left: '10px',
                      backgroundColor: 'rgba(255, 255, 255, 0.94)',
                      color: '#0f172a',
                      borderRadius: '6px',
                      padding: '3px 9px',
                      fontSize: '12px',
                      fontWeight: '600',
                      boxShadow: '0 1px 3px rgba(15, 23, 42, 0.14)',
                    }}
                  >
                    {venue.sportLabel}
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      backgroundColor: 'rgba(15, 23, 42, 0.78)',
                      color: '#ffffff',
                      borderRadius: '6px',
                      padding: '3px 8px',
                      fontSize: '11.5px',
                      fontWeight: '600',
                    }}
                  >
                    {venue.courtsCount} courts
                  </span>
                </div>

                {/* Card Details */}
                <div
                  style={{
                    padding: '15px 16px 16px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                    }}
                  >
                    <h2
                      style={{
                        margin: 0,
                        fontSize: '15.5px',
                        fontWeight: '700',
                        color: '#0f172a',
                        lineHeight: 1.35,
                      }}
                    >
                      {venue.name}
                    </h2>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span style={{ color: '#d97706' }}>★</span> {venue.rating}{' '}
                      <span style={{ color: '#94a3b8', fontWeight: '400' }}>
                        ({venue.reviewCount})
                      </span>
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '6px',
                      fontSize: '13px',
                      color: '#64748b',
                      lineHeight: 1.4,
                      marginBottom: '6px',
                    }}
                  >
                    <PinIcon />
                    <span>{venue.address}</span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12.5px',
                      color: '#64748b',
                      marginBottom: '12px',
                    }}
                  >
                    <ClockIcon />
                    <span>
                      {venue.openHours} &bull; {venue.surface}
                    </span>
                  </div>

                  {/* Quick Available Time Slots */}
                  <div style={{ marginBottom: '14px' }}>
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: '600',
                        color: '#64748b',
                        marginBottom: '6px',
                      }}
                    >
                      Open slots today
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {venue.availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className="home-slot-chip"
                          onClick={() => handleBookClick(venue, slot)}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Price + CTA */}
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '12px',
                      borderTop: '1px solid #f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: '16px',
                          fontWeight: '700',
                          color: '#0f172a',
                        }}
                      >
                        {formatVnd(venue.pricePerHour)}
                      </span>
                      <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                        {' '}
                        / hour
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookClick(venue)}
                      style={{
                        padding: '8px 15px',
                        borderRadius: '8px',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '600',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#047857';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#059669';
                      }}
                    >
                      Book court
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Browse by City Strip */}
        <section id="browse-areas" style={{ marginTop: '40px' }}>
          <h2
            style={{
              margin: '0 0 14px 0',
              fontSize: '17px',
              fontWeight: '700',
              color: '#0f172a',
            }}
          >
            Browse by city
          </h2>
          <div className="home-city-grid">
            {citySummary.map((city) => {
              const isSelected = selectedArea === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    setSelectedArea(isSelected ? 'all' : city.id);
                    scrollToVenues();
                  }}
                  style={{
                    textAlign: 'left',
                    backgroundColor: '#ffffff',
                    border: `1px solid ${isSelected ? '#059669' : '#e2e8f0'}`,
                    borderRadius: '10px',
                    padding: '16px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '15px',
                        fontWeight: '600',
                        color: '#0f172a',
                        marginBottom: '2px',
                      }}
                    >
                      {city.label}
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>
                      {city.venueCount} venues &bull; {city.totalCourts} courts
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: '600',
                      color: isSelected ? '#059669' : '#64748b',
                    }}
                  >
                    {isSelected ? 'Selected' : 'View →'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Simple Venue Owner Bar */}
        {!clientUser && (
          <section
            style={{
              marginTop: '32px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '22px 24px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <h2
                style={{
                  margin: '0 0 4px 0',
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#0f172a',
                }}
              >
                Manage a sports venue?
              </h2>
              <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>
                Create a Venue Owner account to publish court schedules, pricing, and
                accept online bookings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('/register')}
              style={{
                padding: '10px 18px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                fontSize: '14px',
                fontWeight: '600',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
            >
              Get started
            </button>
          </section>
        )}
      </main>

      {/* Full-Width Web App Footer */}
      <footer
        style={{
          width: '100%',
          backgroundColor: '#0f172a',
          color: '#cbd5e1',
          borderTop: '1px solid #1e293b',
          paddingTop: '48px',
        }}
      >
        <div className="home-inner">
          <div className="home-footer-grid" style={{ paddingBottom: '36px' }}>
            {/* Column 1: Brand & Support Info */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '14px',
                }}
              >
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontWeight: '800',
                    fontSize: '18px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  S
                </span>
                <span
                  style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: '#ffffff',
                    letterSpacing: '-0.3px',
                  }}
                >
                  SportSlot
                </span>
              </div>

              <p
                style={{
                  margin: '0 0 18px 0',
                  fontSize: '13.5px',
                  color: '#94a3b8',
                  lineHeight: 1.6,
                  maxWidth: '340px',
                }}
              >
                Sports court discovery and online reservation platform for players
                and venue owners across Vietnam.
              </p>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '13px',
                  color: '#94a3b8',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <IconMail size={14} color="#64748b" />
                  <span>support@sportslot.vn</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ClockIcon />
                  <span>Customer support: 07:00 - 22:00 daily</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  <PinIcon />
                  <span>Ho Chi Minh City, Vietnam</span>
                </div>
              </div>
            </div>

            {/* Column 2: Sports */}
            <div>
              <h3
                style={{
                  margin: '0 0 14px 0',
                  fontSize: '13px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  color: '#ffffff',
                }}
              >
                Sports
              </h3>
              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {SPORT_CATEGORIES.filter((s) => s.id !== 'all').map((sport) => (
                  <li key={sport.id}>
                    <button
                      type="button"
                      className="home-footer-link"
                      onClick={() => {
                        setSelectedSport(sport.id);
                        scrollToVenues();
                      }}
                    >
                      {sport.label} courts
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Cities */}
            <div>
              <h3
                style={{
                  margin: '0 0 14px 0',
                  fontSize: '13px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  color: '#ffffff',
                }}
              >
                Locations
              </h3>
              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {AREA_OPTIONS.filter((a) => a.id !== 'all').map((area) => (
                  <li key={area.id}>
                    <button
                      type="button"
                      className="home-footer-link"
                      onClick={() => {
                        setSelectedArea(area.id);
                        scrollToVenues();
                      }}
                    >
                      {area.label}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    className="home-footer-link"
                    onClick={() => {
                      handleResetFilters();
                      scrollToVenues();
                    }}
                  >
                    View all venues
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Account & Resources (ZERO Admin link) */}
            <div>
              <h3
                style={{
                  margin: '0 0 14px 0',
                  fontSize: '13px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  color: '#ffffff',
                }}
              >
                Account &amp; Info
              </h3>
              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {clientUser ? (
                  <>
                    <li>
                      <button
                        type="button"
                        className="home-footer-link"
                        onClick={() => onNavigate && onNavigate('/account')}
                      >
                        My Account
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className="home-footer-link"
                        onClick={onLogout}
                      >
                        Log out
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <button
                        type="button"
                        className="home-footer-link"
                        onClick={() => onNavigate && onNavigate('/login')}
                      >
                        Log in
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className="home-footer-link"
                        onClick={() => onNavigate && onNavigate('/register')}
                      >
                        Create account
                      </button>
                    </li>
                  </>
                )}
                <li>
                  <button
                    type="button"
                    className="home-footer-link"
                    onClick={handleOpenTermsModal}
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Meta Bar */}
          <div
            style={{
              borderTop: '1px solid #1e293b',
              padding: '18px 0',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              fontSize: '12.5px',
              color: '#64748b',
            }}
          >
            <span>&copy; 2027 SportSlot. All rights reserved.</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <button
                type="button"
                className="home-footer-link"
                style={{ fontSize: '12.5px' }}
                onClick={handleOpenTermsModal}
              >
                Terms
              </button>
              <button
                type="button"
                className="home-footer-link"
                style={{ fontSize: '12.5px' }}
                onClick={handleOpenTermsModal}
              >
                Privacy
              </button>
              <span style={{ color: '#94a3b8', fontWeight: '500' }}>
                VND (₫) &bull; Vietnam
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Terms of Service Modal (fetches live active Term from BE, safe plain text) */}
      {showTermsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-terms-title"
          onClick={() => setShowTermsModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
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
              maxWidth: '560px',
              maxHeight: '80vh',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              color: '#0f172a',
              boxShadow: '0 20px 45px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconFileText size={18} color="#059669" />
                <h2
                  id="home-terms-title"
                  style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}
                >
                  {activeTerm?.title || 'Terms of Service'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                aria-label="Close Terms modal"
                style={{ color: '#64748b', display: 'flex', padding: '4px' }}
              >
                <IconX size={18} />
              </button>
            </div>
            <div
              style={{
                padding: '18px 20px',
                overflowY: 'auto',
                fontSize: '13.5px',
                color: '#334155',
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
              }}
            >
              {termsLoading
                ? 'Loading Terms of Service...'
                : activeTerm?.content || 'No Terms of Service published yet.'}
            </div>
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '600',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
