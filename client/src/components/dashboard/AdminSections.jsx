import { useEffect, useState } from "react";
import {
  CalendarDays, Check, ClipboardCheck, Inbox, Search, Stethoscope, UsersRound, X,
} from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import api from "../../lib/api.js";
import { formatDate, formatFee, formatTime, fullName, localDate } from "../../lib/format.js";
import {
  AdminBadge, AdminConfirmation, AdminHeading, AdminList, AdminPerson, AdminTable,
  removeItem, replaceItem, visitStatuses,
} from "./AdminShared.jsx";
import { useAdminActions, useAdminData } from "./adminData.js";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function accountRole(user) {
  if (user.isAdmin) return "Admin";
  if (user.isDoctor) return "Doctor";
  return "Patient";
}

function Contact({ email, mobile }) {
  return (
    <div className="admin-contact">
      {email && <a href={`mailto:${email}`}>{email}</a>}
      {mobile && <span>{mobile}</span>}
      {!email && !mobile && <span>—</span>}
    </div>
  );
}

export function AdminUsers({ onChange }) {
  const currentUser = useSelector((state) => state.auth.user);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const resource = useAdminData(`/admin/users?q=${encodeURIComponent(search)}`);
  const actions = useAdminActions(onChange);
  const users = resource.data?.users;
  const columns = [
    { key: "user", label: "Account", render: (row) => <AdminPerson person={row} /> },
    { key: "contact", label: "Contact", render: (row) => <Contact email={row.email} mobile={row.mobile} /> },
    { key: "role", label: "Role", render: (row) => <AdminBadge tone={row.isAdmin || row.isDoctor ? "brand" : "neutral"}>{accountRole(row)}</AdminBadge> },
    { key: "joined", label: "Joined", render: (row) => formatDate(row.createdAt) },
    {
      key: "actions",
      label: "Actions",
      render: (row) => row._id === currentUser?._id ? <span className="muted">Your account</span> : (
        <button type="button" className="button button-quiet admin-remove" disabled={actions.busy}
          onClick={() => actions.confirm({
            title: `Remove ${fullName(row)}?`,
            description: "This permanently deletes their account and associated visits, notifications, and reviews.",
            label: "Remove account",
            danger: true,
            request: () => api.delete(`/admin/users/${row._id}`),
            update: () => removeItem(resource, "users", row._id),
          })}>
          Remove
        </button>
      ),
    },
  ];

  return (
    <>
      <AdminHeading title="Users" description="Find patient, doctor, and administrator accounts.">
        <label className="admin-search">
          <span className="admin-visually-hidden">Search users by name or email</span>
          <Search size={18} aria-hidden="true" />
          <input className="input" type="search" value={query} placeholder="Search by name or email"
            onChange={(event) => setQuery(event.target.value)} />
        </label>
      </AdminHeading>
      <AdminList resource={resource} items={users} empty={{
        icon: UsersRound,
        title: search ? "No matching accounts" : "No accounts yet",
        description: search ? "Try a different name or email address." : "New accounts will appear here.",
        children: search && <button type="button" className="button button-secondary"
          onClick={() => { setQuery(""); setSearch(""); }}>Clear search</button>,
      }}>
        <AdminTable title="User accounts" columns={columns} items={users} />
      </AdminList>
      <AdminConfirmation actions={actions} />
    </>
  );
}

export function AdminDoctors({ onChange }) {
  const resource = useAdminData("/admin/doctors");
  const actions = useAdminActions(onChange);
  const doctors = resource.data?.doctors;
  const columns = [
    {
      key: "doctor", label: "Doctor", render: (row) => (
        <Link className="admin-person-link" to={`/doctors/${row._id}`}>
          <AdminPerson person={row.user} fallback="Former doctor" doctor detail={row.specialization} />
        </Link>
      ),
    },
    { key: "contact", label: "Contact", render: (row) => <Contact email={row.user?.email} mobile={row.user?.mobile} /> },
    { key: "clinic", label: "Clinic", render: (row) => row.clinic || "—" },
    { key: "rating", label: "Rating", render: (row) => row.ratingCount ? `${row.ratingAvg.toFixed(1)} (${row.ratingCount})` : "—" },
    { key: "fee", label: "Fee", render: (row) => formatFee(row.fees) },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <button type="button" className="button button-quiet admin-remove" disabled={actions.busy}
          onClick={() => actions.confirm({
            title: `Remove Dr. ${fullName(row.user)}’s practice?`,
            description: "The listing will be removed and upcoming visits will be cancelled. The doctor can still use their account.",
            label: "Remove practice",
            danger: true,
            request: () => api.delete(`/admin/doctors/${row._id}`),
            update: () => removeItem(resource, "doctors", row._id),
          })}>
          Remove
        </button>
      ),
    },
  ];

  return (
    <>
      <AdminHeading title="Doctors" description="Manage listed practices and view their contact details." />
      <AdminList resource={resource} items={doctors} empty={{
        icon: Stethoscope, title: "No listed doctors", description: "Approved practices will appear here.",
      }}>
        <AdminTable title="Listed practices" columns={columns} items={doctors} />
      </AdminList>
      <AdminConfirmation actions={actions} />
    </>
  );
}

function ApplicationDetails({ application }) {
  const { availability, qualifications, clinic, languages, experience, fees } = application;
  const days = availability?.days?.map((day) => weekdays[day]).join(", ");
  const hours = availability && `${formatTime(availability.start)} – ${formatTime(availability.end)}`;
  return (
    <>
      <dl className="admin-application-details">
        <div><dt>Experience</dt><dd>{experience} {experience === 1 ? "year" : "years"}</dd></div>
        <div><dt>Consultation fee</dt><dd>{formatFee(fees)}</dd></div>
        {qualifications && <div><dt>Qualifications</dt><dd>{qualifications}</dd></div>}
        {clinic && <div><dt>Clinic</dt><dd>{clinic}</dd></div>}
        {languages?.length > 0 && <div><dt>Languages</dt><dd>{languages.join(", ")}</dd></div>}
        {days && <div><dt>Availability</dt><dd>{days}<br />{hours} · {availability.slotMinutes} min</dd></div>}
      </dl>
      {application.about && <p className="admin-application-about">{application.about}</p>}
    </>
  );
}

export function AdminApplications({ onChange }) {
  const resource = useAdminData("/admin/applications");
  const actions = useAdminActions(onChange);
  const applications = resource.data?.applications;

  function review(application, status) {
    const request = () => api.put(`/admin/applications/${application._id}/${status}`);
    const update = () => removeItem(resource, "applications", application._id);
    if (status === "accept") {
      actions.perform({ request, update });
    } else {
      actions.confirm({
        title: `Decline ${fullName(application.user)}’s application?`,
        description: "The applicant will be notified and can submit a new application.",
        label: "Decline application",
        danger: true,
        request,
        update,
      });
    }
  }

  return (
    <>
      <AdminHeading title="Applications" description="Review new practices before they appear in the directory." />
      <AdminList resource={resource} items={applications} empty={{
        icon: ClipboardCheck, title: "No applications to review", description: "New applications will appear here.",
      }}>
        <div className="admin-application-list">
          <AnimatePresence initial={false}>
            {applications?.map((application) => (
              <motion.article className="panel admin-application" key={application._id} layout="position" exit={{ opacity: 0 }}>
                <div className="admin-card-heading">
                  <AdminPerson person={application.user} detail={application.specialization} />
                  <AdminBadge tone="booked">Pending</AdminBadge>
                </div>
                <Contact email={application.user?.email} mobile={application.user?.mobile} />
                <ApplicationDetails application={application} />
                <footer className="admin-card-footer">
                  <span className="muted">Submitted {formatDate(application.createdAt)}</span>
                  <div className="admin-row-actions">
                    <button type="button" className="button button-secondary" disabled={actions.busy}
                      onClick={() => review(application, "reject")}><X size={16} aria-hidden="true" /> Decline</button>
                    <button type="button" className="button button-primary" disabled={actions.busy}
                      onClick={() => review(application, "accept")}><Check size={16} aria-hidden="true" /> Approve</button>
                  </div>
                </footer>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      </AdminList>
      <AdminConfirmation actions={actions} />
    </>
  );
}

export function AdminVisits({ onChange }) {
  const resource = useAdminData("/admin/appointments");
  const actions = useAdminActions(onChange);
  const [filter, setFilter] = useState("all");
  const rows = resource.data?.appointments;
  const visits = filter === "all" ? rows : rows?.filter((visit) => visit.status === filter);
  const filters = { all: "All", ...visitStatuses };

  function changeVisit(row, action) {
    const complete = action === "complete";
    actions.confirm({
      title: complete ? "Mark this visit complete?" : "Cancel this visit?",
      description: complete
        ? "The patient will be notified and can leave a review."
        : "The doctor and patient will be notified, and the time will open for bookings.",
      label: complete ? "Mark complete" : "Cancel visit",
      danger: !complete,
      request: () => api.put(`/appointments/${row._id}/${action}`),
      update: () => replaceItem(resource, "appointments", row._id, (visit) => ({
        ...visit,
        status: complete ? "completed" : "cancelled",
        cancelledBy: complete ? null : "admin",
      })),
    });
  }

  const columns = [
    {
      key: "date", label: "Visit", render: (row) => (
        <div className="admin-table-date"><strong>{formatDate(row.date)}</strong><span>{formatTime(row.time)}</span></div>
      ),
    },
    { key: "patient", label: "Patient", render: (row) => <AdminPerson person={row.patient} fallback="Former patient" /> },
    {
      key: "doctor", label: "Doctor", render: (row) => (
        <AdminPerson person={row.doctor} fallback="Former doctor" doctor detail={row.doctor?.specialization} />
      ),
    },
    { key: "status", label: "Status", render: (row) => <AdminBadge tone={row.status}>{visitStatuses[row.status]}</AdminBadge> },
    {
      key: "actions", label: "Actions", render: (row) => row.status === "booked" && row.patient && row.doctor ? (
        <div className="admin-row-actions">
          {row.date <= localDate() && <button type="button" className="button button-secondary"
            disabled={actions.busy} onClick={() => changeVisit(row, "complete")}>Mark complete</button>}
          <button type="button" className="button button-quiet admin-remove" disabled={actions.busy}
            onClick={() => changeVisit(row, "cancel")}>Cancel</button>
        </div>
      ) : <span className="muted">—</span>,
    },
  ];

  return (
    <>
      <AdminHeading title="Visits" description="Review booked, completed, and cancelled appointments." />
      <LayoutGroup id="admin-visit-filter">
        <div className="admin-filter" role="group" aria-label="Visit status">
          {Object.entries(filters).map(([value, label]) => (
            <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {filter === value && <motion.span layoutId="admin-filter-selection" className="admin-filter-selection" />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>
      <AdminList resource={resource} items={visits} empty={{
        icon: CalendarDays, title: "No visits to show",
        description: filter === "all" ? "New appointments will appear here." : "There are no visits with this status.",
      }}>
        <AdminTable title="Appointments" columns={columns} items={visits} />
      </AdminList>
      <AdminConfirmation actions={actions} />
    </>
  );
}

export function AdminMessages({ onChange }) {
  const resource = useAdminData("/admin/messages");
  const actions = useAdminActions(onChange);
  const messages = resource.data?.messages;

  function changeStatus(message) {
    const status = message.status === "new" ? "resolved" : "new";
    actions.perform({
      request: () => api.put(`/admin/messages/${message._id}`, { status }),
      update: ({ message: updated }) => replaceItem(resource, "messages", message._id, () => updated),
      success: status === "resolved" ? "Message resolved" : "Message reopened",
    });
  }

  function deleteMessage(message) {
    actions.confirm({
      title: "Delete this message?",
      description: `The message from ${message.name} will be removed from the inbox.`,
      label: "Delete message",
      danger: true,
      request: () => api.delete(`/admin/messages/${message._id}`),
      update: () => removeItem(resource, "messages", message._id),
    });
  }

  return (
    <>
      <AdminHeading title="Messages" description="Read messages sent through the contact form." />
      <AdminList resource={resource} items={messages} empty={{
        icon: Inbox, title: "Inbox is empty", description: "New contact messages will appear here.",
      }}>
        <div className="admin-message-list">
          <AnimatePresence initial={false}>
            {messages?.map((message) => (
              <motion.article className="panel admin-message" key={message._id} layout="position" exit={{ opacity: 0 }}>
                <div className="admin-card-heading">
                  <div>
                    <h2>{message.name}</h2>
                    <Contact email={message.email} />
                  </div>
                  <AdminBadge tone={message.status === "new" ? "booked" : "completed"}>
                    {message.status === "new" ? "New" : "Resolved"}
                  </AdminBadge>
                </div>
                <p className="admin-message-body">{message.message}</p>
                <footer className="admin-card-footer">
                  <span className="muted">Received {formatDate(message.createdAt)}</span>
                  <div className="admin-row-actions">
                    <button type="button" className="button button-quiet admin-remove" disabled={actions.busy}
                      onClick={() => deleteMessage(message)}>Delete</button>
                    <button type="button" className="button button-secondary" disabled={actions.busy}
                      onClick={() => changeStatus(message)}>{message.status === "new" ? "Mark resolved" : "Reopen"}</button>
                  </div>
                </footer>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      </AdminList>
      <AdminConfirmation actions={actions} />
    </>
  );
}
