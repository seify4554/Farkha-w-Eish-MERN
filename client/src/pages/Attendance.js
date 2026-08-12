import React, { useEffect, useMemo, useState } from "react";
import { api, apiError, getAll, remove } from "../api";
import CrudTable from "../components/CrudTable";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const formatDistance = (meters) => meters == null ? "-" : meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(2)} km`;

export default function Attendance() {
  const { user } = useAuth();
  const { t, formatDate } = useLanguage();
  const [rows, setRows] = useState([]), [store, setStore] = useState(null), [position, setPosition] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const load = () => Promise.all([getAll("/attendance"), getAll("/attendance/store")]).then(([a, b]) => { setRows(a); setStore(b); }).catch((err) => setError(apiError(err)));
  useEffect(() => { load(); }, []);
  const activeShift = useMemo(() => rows.find((x) => !x.clockOut && (user.role !== "Admin" || x.employee?._id === user._id)), [rows, user]);

  const clockIn = () => {
    if (!navigator.geolocation) { setError("This browser does not support geolocation."); return; }
    setBusy(true); setError("");
    navigator.geolocation.getCurrentPosition(async (p) => {
      const current = { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracyMeters: p.coords.accuracy };
      setPosition(current);
      try {
        const { data } = await api.post("/attendance/clock-in", current);
        setPosition({ ...current, distanceMeters: data.record.distanceMeters, status: data.record.status });
        await load();
      } catch (err) { setError(apiError(err)); }
      finally { setBusy(false); }
    }, () => {
      setError("Location unavailable. Allow location permission and try again."); setBusy(false);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };

  const clockOut = async () => {
    if (!activeShift) return;
    setBusy(true); setError("");
    try { await api.put(`/attendance/${activeShift._id}/clock-out`); await load(); }
    catch (err) { setError(apiError(err)); }
    finally { setBusy(false); }
  };

  const deleteRow = async (id) => {
    if (!window.confirm(t("Delete this attendance record?"))) return;
    try { await remove("/attendance", id); load(); } catch (err) { setError(apiError(err)); }
  };

  return <>
    <div className="pageHeader"><div><h1>{t("Attendance")}</h1><p className="muted">{t("GPS is recorded for transparency, but distance does not block clock-in.")}</p></div></div>
    {error && <div className="errorBox">{t(error)}</div>}
    <div className="attendanceGrid">
      <div className="panel locationPanel">
        <h2>{t("MSA Demo Branch")}</h2>
        <p>{store?.address || t("Loading branch location...")}</p>
        {store && <><p><b>{t("Store GPS:")}</b> {store.latitude.toFixed(6)}, {store.longitude.toFixed(6)}</p><p><b>{t("Labels:")}</b> {t("On site")} ≤ {store.onSiteRadiusMeters} m · {t("Nearby")} ≤ {store.nearbyRadiusMeters} m · {t("Remote")}.</p></>}
        <p className="successNote">{t("Clock-in is allowed from any distance. The system records where the employee was and how far away they were.")}</p>
      </div>
      <div className="panel locationPanel">
        <h2>{t("Your Current Shift")}</h2>
        <p><b>{t("Signed in as:")}</b> {user.name} ({t(user.role)})</p>
        {position && <>
          <p><b>{t("Your GPS:")}</b> {position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}</p>
          <p><b>{t("GPS accuracy:")}</b> ±{Math.round(position.accuracyMeters || 0)} m</p>
          {position.distanceMeters != null && <p><b>{t("Distance from store:")}</b> {formatDistance(position.distanceMeters)} · <span className={`statusPill ${String(position.status).replace(" ", "-")}`}>{t(position.status)}</span></p>}
          <a className="mapLink" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${position.latitude},${position.longitude}`}>{t("View my recorded location")}</a>
        </>}
        <div className="clockActions">
          <button className="primary" type="button" onClick={clockIn} disabled={busy || Boolean(activeShift)}>{busy ? t("Getting GPS...") : activeShift ? t("Already Clocked In") : t("Clock In With GPS")}</button>
          <button className="secondary" type="button" onClick={clockOut} disabled={busy || !activeShift}>{t("Clock Out")}</button>
        </div>
      </div>
    </div>
    <CrudTable rows={rows} columns={[
      { key: "employee", label: t("Employee"), searchValue: (x) => x.employee?.name, render: (x) => x.employee?.name || "" },
      { key: "clockIn", label: t("Clock In"), render: (x) => x.clockIn ? formatDate(x.clockIn) : "" },
      { key: "clockOut", label: t("Clock Out"), render: (x) => x.clockOut ? formatDate(x.clockOut) : t("Active") },
      { key: "hoursWorked", label: t("Hours"), render: (x) => x.hoursWorked == null ? "-" : x.hoursWorked.toFixed(2) },
      { key: "distanceMeters", label: t("Distance"), render: (x) => formatDistance(x.distanceMeters) },
      { key: "accuracyMeters", label: t("GPS Accuracy"), render: (x) => x.accuracyMeters == null ? "-" : `±${Math.round(x.accuracyMeters)} m` },
      { key: "status", label: t("Location"), render: (x) => <span className={`statusPill ${String(x.status).replace(" ", "-")}`}>{t(x.status)}</span> },
      { key: "map", label: t("Map"), searchValue: () => "", render: (x) => <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${x.latitude},${x.longitude}`}>{t("Open")}</a> },
    ]} onDelete={user.role === "Admin" ? deleteRow : undefined} />
  </>;
}
