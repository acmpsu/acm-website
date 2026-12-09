import { buttonClass } from "@/components/ui/Button";
import { COMMITTEES } from "@/lib/constants";
import { EVENT_CATEGORIES, categoryStyles } from "@/lib/events";
import type { EventFilters as Filters } from "@/lib/officerEvents";
import styles from "./officer.module.css";

/** A plain GET form, so filters live in the URL and work without JavaScript. */
export function EventFilters({ filters }: { filters: Filters }) {
  return (
    <form method="get" className={styles.filters} role="search">
      <div>
        <label htmlFor="filter_q" className={styles.label}>
          Search
        </label>
        <input
          id="filter_q"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Title or location"
          className={styles.field}
        />
      </div>
      <div>
        <label htmlFor="filter_when" className={styles.label}>
          When
        </label>
        <select
          id="filter_when"
          name="when"
          defaultValue={filters.when}
          className={styles.field}
        >
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
          <option value="all">All</option>
        </select>
      </div>
      <div>
        <label htmlFor="filter_category" className={styles.label}>
          Category
        </label>
        <select
          id="filter_category"
          name="category"
          defaultValue={filters.category ?? ""}
          className={styles.field}
        >
          <option value="">All</option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {categoryStyles[category].label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="filter_committee" className={styles.label}>
          Committee
        </label>
        <select
          id="filter_committee"
          name="committee"
          defaultValue={filters.committee ?? ""}
          className={styles.field}
        >
          <option value="">All</option>
          {COMMITTEES.map((committee) => (
            <option key={committee.id} value={committee.id}>
              {committee.shortName}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className={buttonClass("secondary")}>
        Apply filters
      </button>
    </form>
  );
}
