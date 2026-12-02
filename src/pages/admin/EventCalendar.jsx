
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  MapPin,
  Phone,
  Users,
  Clock,
  IndianRupee,
  Search,
  CalendarCheck,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import "./EventCalendar.css";

const EVENT_TYPES = {
  Wedding: "#DB2777",
  Reception: "#7C3AED",
  Birthday: "#D97706",
  Engagement: "#0891B2",
  Anniversary: "#DC2626",
  "Corporate Event": "#2563EB",
  Other: "#16A34A",
};

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(value) {
  if (!value) return "Not specified";

  return new Date(`${value}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

function money(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function getEventColor(type) {
  return EVENT_TYPES[type] || EVENT_TYPES.Other;
}

export default function EventCalendar({ onClose }) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(
    () => formatDate(new Date())
  );
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .order("event_date", { ascending: true });

    if (fetchError) {
      console.error("Calendar fetch error:", fetchError);
      setError(fetchError.message);
      setEvents([]);
    } else {
      setEvents(data || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const eventMap = useMemo(() => {
    const map = {};

    events.forEach((event) => {
      if (!event.event_date) return;

      const date = String(event.event_date).slice(0, 10);

      if (!map[date]) map[date] = [];

      map[date].push(event);
    });

    return map;
  }, [events]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();

    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
    const result = [];

    for (let i = 0; i < totalCells; i++) {
      let date;
      let outside = false;

      if (i < firstDay) {
        date = new Date(
          year,
          month - 1,
          previousMonthDays - firstDay + i + 1
        );
        outside = true;
      } else if (i >= firstDay + daysInMonth) {
        date = new Date(
          year,
          month + 1,
          i - firstDay - daysInMonth + 1
        );
        outside = true;
      } else {
        date = new Date(year, month, i - firstDay + 1);
      }

      result.push({
        date,
        key: formatDate(date),
        outside,
      });
    }

    return result;
  }, [currentMonth]);

  const selectedEvents = useMemo(() => {
    return (eventMap[selectedDate] || []).filter((event) => {
      const term = search.trim().toLowerCase();

      if (!term) return true;

      return (
        String(event.customer_name || "").toLowerCase().includes(term) ||
        String(event.phone || "").toLowerCase().includes(term) ||
        String(event.event_type || "").toLowerCase().includes(term) ||
        String(event.bill_number || "").toLowerCase().includes(term)
      );
    });
  }, [eventMap, selectedDate, search]);

  const monthEvents = useMemo(() => {
    return events.filter((event) => {
      if (!event.event_date) return false;

      const date = new Date(`${event.event_date}T00:00:00`);

      return (
        date.getMonth() === currentMonth.getMonth() &&
        date.getFullYear() === currentMonth.getFullYear()
      );
    });
  }, [events, currentMonth]);

  const today = formatDate(new Date());

  const changeMonth = (amount) => {
    setCurrentMonth((previous) => {
      return new Date(
        previous.getFullYear(),
        previous.getMonth() + amount,
        1
      );
    });
  };

  const goToToday = () => {
    const now = new Date();
    setCurrentMonth(now);
    setSelectedDate(formatDate(now));
    setSelectedEvent(null);
  };

  const openEvent = (event) => {
    setSelectedEvent(event);
  };

  return (
    <div className="event-calendar">
      <div className="ec-header">
        <div className="ec-heading">
          <div className="ec-heading-icon">
            <CalendarDays size={25} />
          </div>

          <div>
            <h2>Event Calendar</h2>
            <p>Manage and view your catering bookings</p>
          </div>
        </div>

        <div className="ec-header-actions">
          <button
            className="ec-button ec-refresh"
            onClick={fetchEvents}
            disabled={loading}
            type="button"
          >
            <RefreshCw size={16} className={loading ? "ec-spin" : ""} />
            Refresh
          </button>

          {onClose && (
            <button
              className="ec-icon-button"
              onClick={onClose}
              type="button"
              aria-label="Close calendar"
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="ec-error">
          <strong>Unable to load bookings.</strong>
          <p>{error}</p>
          <button onClick={fetchEvents} type="button">
            Try again
          </button>
        </div>
      )}

      <div className="ec-stats">
        <div className="ec-stat-card">
          <span>Total bookings this month</span>
          <strong>{monthEvents.length}</strong>
        </div>

        <div className="ec-stat-card">
          <span>Upcoming bookings</span>
          <strong>
            {
              events.filter(
                (event) =>
                  event.event_date &&
                  String(event.event_date).slice(0, 10) >= today
              ).length
            }
          </strong>
        </div>

        <div className="ec-stat-card">
          <span>Events today</span>
          <strong>{(eventMap[today] || []).length}</strong>
        </div>
      </div>

      <div className="ec-main">
        <section className="ec-calendar-panel">
          <div className="ec-month-toolbar">
            <div>
              <h3>
                {MONTHS[currentMonth.getMonth()]}{" "}
                {currentMonth.getFullYear()}
              </h3>
              <p>Select a date to view bookings</p>
            </div>

            <div className="ec-month-actions">
              <button
                type="button"
                className="ec-button"
                onClick={goToToday}
              >
                Today
              </button>

              <button
                type="button"
                className="ec-icon-button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={19} />
              </button>

              <button
                type="button"
                className="ec-icon-button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>

          <div className="ec-grid">
            {WEEKDAYS.map((day) => (
              <div className="ec-weekday" key={day}>
                {day}
              </div>
            ))}

            {calendarDays.map(({ date, key, outside }) => {
              const dayEvents = eventMap[key] || [];
              const isToday = key === today;
              const isSelected = key === selectedDate;

              return (
                <button
                  type="button"
                  key={key}
                  className={[
                    "ec-day",
                    outside ? "ec-outside" : "",
                    isToday ? "ec-today" : "",
                    isSelected ? "ec-selected" : "",
                  ].join(" ")}
                  onClick={() => {
                    setSelectedDate(key);
                    setSelectedEvent(null);
                    setSearch("");
                  }}
                >
                  <span className="ec-day-number">
                    {date.getDate()}
                  </span>

                  <div className="ec-day-events">
                    {dayEvents.slice(0, 2).map((event) => (
                      <span
                        key={event.id}
                        className="ec-event-chip"
                        style={{
                          backgroundColor: getEventColor(event.event_type),
                        }}
                      >
                        {event.customer_name || "Booking"}
                      </span>
                    ))}

                    {dayEvents.length > 2 && (
                      <span className="ec-more">
                        +{dayEvents.length - 2} more
                      </span>
                    )}
                  </div>

                  {dayEvents.length > 0 && (
                    <span className="ec-event-count">
                      {dayEvents.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="ec-legend">
            {Object.entries(EVENT_TYPES).map(([name, color]) => (
              <span key={name} className="ec-legend-item">
                <i style={{ backgroundColor: color }} />
                {name}
              </span>
            ))}
          </div>
        </section>

        <aside className="ec-bookings-panel">
          <div className="ec-bookings-heading">
            <div>
              <h3>Bookings</h3>
              <p>{formatDisplayDate(selectedDate)}</p>
            </div>

            <span className="ec-count-badge">
              {(eventMap[selectedDate] || []).length}
            </span>
          </div>

          <div className="ec-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search customer or event..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {loading ? (
            <div className="ec-empty">
              <RefreshCw size={25} className="ec-spin" />
              <p>Loading bookings...</p>
            </div>
          ) : selectedEvents.length === 0 ? (
            <div className="ec-empty">
              <CalendarDays size={35} />
              <strong>No bookings found</strong>
              <p>Select another date or change your search.</p>
            </div>
          ) : (
            <div className="ec-booking-list">
              {selectedEvents.map((event) => (
                <button
                  type="button"
                  key={event.id}
                  className={[
                    "ec-booking-card",
                    selectedEvent?.id === event.id ? "active" : "",
                  ].join(" ")}
                  onClick={() => openEvent(event)}
                >
                  <span
                    className="ec-booking-color"
                    style={{
                      backgroundColor: getEventColor(event.event_type),
                    }}
                  />

                  <span className="ec-booking-content">
                    <strong>{event.customer_name || "Unnamed customer"}</strong>
                    <span>{event.event_type || "Other"}</span>
                    <small>
                      {event.event_time || "Time not specified"}
                    </small>
                  </span>

                  <ChevronRight size={17} />
                </button>
              ))}
            </div>
          )}

          {selectedEvent && (
            <div className="ec-detail">
              <div className="ec-detail-heading">
                <div>
                  <span className="ec-detail-label">BOOKING DETAILS</span>
                  <h4>{selectedEvent.customer_name}</h4>
                </div>

                <button
                  type="button"
                  className="ec-icon-button"
                  onClick={() => setSelectedEvent(null)}
                  aria-label="Close booking details"
                >
                  <X size={17} />
                </button>
              </div>

              <span
                className="ec-type-badge"
                style={{
                  backgroundColor: getEventColor(selectedEvent.event_type),
                }}
              >
                {selectedEvent.event_type || "Other"}
              </span>

              <div className="ec-detail-row">
                <CalendarCheck size={17} />
                <span>{formatDisplayDate(selectedEvent.event_date)}</span>
              </div>

              <div className="ec-detail-row">
                <Phone size={17} />
                <span>{selectedEvent.phone || "Not provided"}</span>
              </div>

              <div className="ec-detail-row">
                <Users size={17} />
                <span>{selectedEvent.guests || 0} guests</span>
              </div>

              <div className="ec-detail-row">
                <Clock size={17} />
                <span>{selectedEvent.event_time || "Not specified"}</span>
              </div>

              <div className="ec-detail-row">
                <MapPin size={17} />
                <span>{selectedEvent.address || "No address provided"}</span>
              </div>

              <div className="ec-detail-row">
                <IndianRupee size={17} />
                <span>{money(selectedEvent.final_amount)}</span>
              </div>

              <div className="ec-detail-footer">
                <span>Advance</span>
                <strong>{money(selectedEvent.advance_amount)}</strong>
              </div>

              <div className="ec-detail-footer">
                <span>Status</span>
                <strong className="ec-status">
                  {selectedEvent.status || "Pending"}
                </strong>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
