import { ArrowUpRight, Clock3, Heart, Search, SlidersHorizontal } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import DoctorCard from "../components/doctors/DoctorCard.jsx";
import useBookingQuery from "../components/doctors/useBookingQuery.js";
import EmptyState from "../components/ui/EmptyState.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { errorMessage } from "../lib/api.js";
import { localDate } from "../lib/format.js";
import "../components/doctors/booking.css";

const sorts = [
  ["rating", "Highest rated"],
  ["experience", "Most experienced"],
  ["fee-low", "Lowest fee"],
  ["fee-high", "Highest fee"],
  ["newest", "Recently added"],
];

export default function Doctors() {
  const [params, setParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const q = params.get("q") ?? "";
  const specialization = params.get("specialization") ?? "";
  const sort = sorts.some(([value]) => value === params.get("sort")) ? params.get("sort") : "rating";
  const todayOnly = params.get("available") === "today";
  const savedOnly = Boolean(user) && params.get("saved") === "1";
  const today = localDate();
  const [searchText, setSearchText] = useState(q);
  const timer = useRef();
  const { data: specialties, error: specialtiesError, reload: retrySpecialties } = useBookingQuery("/doctors/specializations");

  const apiParams = new URLSearchParams({ sort });
  if (q) apiParams.set("q", q);
  if (specialization) apiParams.set("specialization", specialization);
  const { data, loading, error, reload } = useBookingQuery(`/doctors?${apiParams}`, { keepPrevious: true });
  const results = (data?.doctors ?? []).filter((doctor) =>
    (!todayOnly || doctor.nextSlot?.date === today) && (!savedOnly || user.favorites?.includes(doctor._id))
  );

  useEffect(() => {
    setSearchText(q);
    return () => clearTimeout(timer.current);
  }, [q]);

  function setFilter(name, value, replace = false) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { replace });
  }

  function search(value) {
    setSearchText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFilter("q", value.trim(), true), 300);
  }

  function clearFilters() {
    clearTimeout(timer.current);
    setSearchText("");
    setParams(new URLSearchParams());
  }

  const hasFilters = Boolean(q || specialization || sort !== "rating" || todayOnly || savedOnly);
  const specialtyOptions = specialties?.specializations ?? [];
  const missingSpecialty = specialization && !specialtyOptions.some(({ name }) => name === specialization);

  return (
    <div className="container booking-page">
      <header className="page-heading booking-heading">
        <div>
          <p className="eyebrow">Doctor directory</p>
          <h1>Find a doctor.</h1>
          <p>Compare specialists, see their fees and find a time that works for you.</p>
        </div>
        <Link className="button button-secondary" to="/care-finder">Help choosing a doctor <ArrowUpRight size={17} /></Link>
      </header>

      <section className="panel doctor-filters" aria-label="Doctor filters">
        <div className="doctor-filter-fields">
          <label className="field">
            <span>Search doctors</span>
            <span className="doctor-search-input">
              <Search size={18} aria-hidden="true" />
              <input className="input" type="search" placeholder="Name, speciality or clinic" value={searchText} onChange={(event) => search(event.target.value)} />
            </span>
          </label>
          <label className="field">
            <span>Speciality</span>
            <select className="input" value={specialization} onChange={(event) => setFilter("specialization", event.target.value)}>
              <option value="">All specialities</option>
              {missingSpecialty && <option>{specialization}</option>}
              {specialtyOptions.map(({ name, count }) => <option key={name} value={name}>{name} ({count})</option>)}
            </select>
          </label>
          <label className="field">
            <span>Sort by</span>
            <select className="input" value={sort} onChange={(event) => setFilter("sort", event.target.value === "rating" ? "" : event.target.value)}>
              {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {specialtiesError && <p role="alert" className="booking-error">{errorMessage(specialtiesError)} <button type="button" className="booking-text-button" onClick={retrySpecialties}>Retry specialities</button></p>}
        <div className="doctor-filter-toggles">
          <button type="button" className="doctor-filter-toggle" aria-pressed={todayOnly} onClick={() => setFilter("available", todayOnly ? "" : "today")}>
            <Clock3 size={16} /> Available today
          </button>
          {user && (
            <button type="button" className="doctor-filter-toggle" aria-pressed={savedOnly} onClick={() => setFilter("saved", savedOnly ? "" : "1")}>
              <Heart size={16} /> Saved only
            </button>
          )}
          {hasFilters && <button type="button" className="booking-text-button" onClick={clearFilters}>Clear filters</button>}
        </div>
      </section>

      <section aria-label="Matching doctors" aria-busy={loading}>
        <div className="doctor-results" aria-live="polite">
          <SlidersHorizontal size={16} aria-hidden="true" />
          {loading && !data ? "Finding doctors…" : `${results.length} ${results.length === 1 ? "doctor" : "doctors"} found`}
        </div>
        {error ? (
          <EmptyState icon={Search} title="Couldn't load doctors" description={errorMessage(error)}>
            <button type="button" className="button button-secondary" onClick={reload}>Try again</button>
          </EmptyState>
        ) : loading && !data ? (
          <div className="doctor-grid" aria-hidden="true">
            {[1, 2, 3].map((item) => <Skeleton key={item} className="doctor-card-skeleton" />)}
          </div>
        ) : results.length ? (
          <div className="doctor-grid">
            <AnimatePresence initial={false}>
              {results.map((doctor, index) => <DoctorCard key={doctor._id} doctor={doctor} index={index} />)}
            </AnimatePresence>
          </div>
        ) : !loading && (
          <EmptyState icon={Search} title="No doctors match these filters" description="Try a different search or clear your filters to see more doctors.">
            <button type="button" className="button button-secondary" onClick={clearFilters}>Clear filters</button>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
