"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, sellersApi, type NewStaffUser, type StaffList } from "@/lib/sellers/api-client";
import { canAdd, refusalMessage, roleNotice } from "@/lib/sellers/staff-view";
import { AddStaffModal } from "./add-staff-modal";
import { StaffRow } from "./staff-row";

export default function StaffPage() {
  const [data, setData] = useState<StaffList>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [refusal, setRefusal] = useState<string>();
  const [added, setAdded] = useState<string>();
  const refusalRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoadFailed(false);
    setData(undefined);
    try {
      setData(await sellersApi.staff());
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (refusal) refusalRef.current?.focus();
  }, [refusal]);

  const ownerName = data?.staff.find((s) => s.role === "owner")?.name ?? "the account owner";
  const notice = data?.me ? roleNotice(data.me) : undefined;

  function openAdd() {
    setAdded(undefined);
    if (data?.me && !canAdd(data.me.role)) {
      setRefusal(refusalMessage(data.me.role, ownerName));
      return;
    }
    setRefusal(undefined);
    setModalOpen(true);
  }

  async function add(user: NewStaffUser) {
    try {
      const created = await sellersApi.addStaff(user);
      setModalOpen(false);
      try {
        const list = await sellersApi.staff();
        setData(list);
        setAdded(`${created.name} was added. This account now has ${list.staff.length} staff users.`);
      } catch {
        setAdded(`${created.name} was added. Reload the page to see the updated list.`);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status !== 422) {
        setModalOpen(false);
        setRefusal(error.message);
        return;
      }
      throw error;
    }
  }

  return (
    <div className="container stack-lg">
      <div className="page-head">
        <h1>Staff users</h1>
        <button className="btn btn-primary" onClick={openAdd} disabled={!data}>
          Add staff user
        </button>
      </div>

      {notice ? (
        <div className="alert alert-warning" role="status">
          {notice}
        </div>
      ) : null}
      {refusal ? (
        <div className="alert alert-danger" role="alert" tabIndex={-1} ref={refusalRef}>
          {refusal}
        </div>
      ) : null}
      {added ? (
        <div className="alert alert-success" role="status">
          {added}
        </div>
      ) : null}

      {loadFailed ? (
        <div className="alert alert-danger" role="alert">
          <strong>Staff users did not load.</strong> Check your connection and try again.
          <div style={{ marginTop: "var(--space-2)" }}>
            <button className="btn btn-secondary btn-sm" onClick={() => void load()}>
              Retry
            </button>
          </div>
        </div>
      ) : data ? (
        <div className="card">
          <div role="list">
            {data.staff.map((user) => (
              <StaffRow key={user.email} user={user} />
            ))}
          </div>
        </div>
      ) : (
        <div className="card stack" aria-busy="true">
          <div className="skeleton" />
          <div className="skeleton" style={{ width: "80%" }} />
          <div className="skeleton" style={{ width: "60%" }} />
        </div>
      )}

      {modalOpen ? <AddStaffModal onClose={() => setModalOpen(false)} onAdd={add} /> : null}
    </div>
  );
}
