"use client";

import React, { useEffect, useMemo, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import type { Value } from "node_modules/react-calendar/dist/esm/shared/types";
import PendingTable from "./PendingTable";
import ManageStatusTable from "./ManageStatusTable";
import {
  FetchAllTimeOffRequests,
  UpdateTimeOffRequestStatus,
} from "@/app/api/time-off-req";
import { userHasPermission } from "@/services";
import type { TimeOffManageRequest, UserMetadata } from "@/types";

const normalizeDateKey = (date: Date) => date.toISOString().slice(0, 10);

const isDateWithinRequest = (request: TimeOffManageRequest, date: Date) => {
  const startDate = new Date(request.startDate);
  const endDate = new Date(request.endDate);
  const normalizedDate = normalizeDateKey(date);

  return (
    normalizedDate >= normalizeDateKey(startDate) && normalizedDate <= normalizeDateKey(endDate)
  );
};

const tileClassName = ({
  date,
  view,
  requests,
}: {
  date: Date;
  view: string;
  requests: TimeOffManageRequest[];
}) => {
  if (view !== "month") return undefined;

  const hasApproved = requests.some(
    (request) => request.status === "approved" && isDateWithinRequest(request, date),
  );
  const hasPending = requests.some(
    (request) => request.status === "pending" && isDateWithinRequest(request, date),
  );
  const hasRejected = requests.some(
    (request) => request.status === "rejected" && isDateWithinRequest(request, date),
  );

  if (hasApproved) return "rounded-full bg-success/20 text-success-content";
  if (hasPending) return "rounded-full bg-warning/20 text-warning-content";
  if (hasRejected) return "rounded-full bg-error/20 text-error-content";

  return undefined;
};

interface TimeOffRequestsPageProps {
  userMetadata: UserMetadata | null;
}

export default function TimeOffRequestsPage({ userMetadata }: TimeOffRequestsPageProps) {
  const [date, setDate] = useState(new Date());
  const [requests, setRequests] = useState<TimeOffManageRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);

  const canManageRequests = userHasPermission(userMetadata, "approve_time_off");

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setError(null);
        const existingRequests = await FetchAllTimeOffRequests(userMetadata);
        setRequests(existingRequests);
      } catch (loadError) {
        console.error("Failed to load time off requests:", loadError);
        setError("Failed to load time off requests.");
      }
    };

    void loadRequests();
  }, [userMetadata]);

  const pendingRequests = useMemo(
    () => requests.filter((request) => request.status === "pending"),
    [requests],
  );
  const processedRequests = useMemo(
    () => requests.filter((request) => request.status !== "pending"),
    [requests],
  );
  const selectedDateRequests = useMemo(
    () => requests.filter((request) => isDateWithinRequest(request, date)),
    [date, requests],
  );

  const onChange = (newDate: Value) => {
    setDate((newDate as Date) ?? new Date());
  };

  const handleStatusChange = async (requestId: string, status: "approved" | "rejected") => {
    try {
      setUpdatingRequestId(requestId);
      const updatedRequest = await UpdateTimeOffRequestStatus({
        requestId,
        status,
        actor: userMetadata,
      });

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request.id === requestId
            ? {
                ...request,
                approved: updatedRequest.approved,
                status: updatedRequest.status,
              }
            : request,
        ),
      );
    } catch (updateError) {
      console.error("Failed to update time off request:", updateError);
      setError("Failed to update time off request.");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  if (error) {
    return <div className="p-10 text-center text-xl text-red-600">Error: {error}</div>;
  }

  return (
    <section className="w-full py-6">
      <div className="mr-auto grid w-full max-w-7xl items-start gap-6 px-3 sm:px-4 lg:grid-cols-12 xl:max-w-[100rem]">
        <div className="card border border-base-content/5 bg-base-100 shadow-xl lg:col-span-4">
          <div className="card-body gap-5">
            <div>
              <p className="text-xs font-semibold tracking-wide text-base-content/70 uppercase">
                Team calendar
              </p>
              <h2 className="card-title text-2xl font-semibold">Time Off Overview</h2>
            </div>

            <div className="rounded-2xl border border-base-200 p-3">
              <Calendar
                onChange={onChange}
                value={date}
                tileClassName={({ date: tileDate, view }) =>
                  tileClassName({ date: tileDate, view, requests })
                }
              />
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border border-base-content/5 bg-base-100 py-3 shadow-lg">
                <p className="text-xs font-semibold tracking-wide text-base-content/70 uppercase">
                  Selected Day
                </p>
                <p className="text-2xl font-semibold">{selectedDateRequests.length}</p>
              </div>
              <div className="rounded-2xl border border-base-content/5 bg-base-100 py-3 shadow-lg">
                <p className="text-xs font-semibold tracking-wide text-base-content/70 uppercase">
                  Approved
                </p>
                <p className="text-2xl font-semibold">
                  {processedRequests.filter((request) => request.status === "approved").length}
                </p>
              </div>
              <div className="rounded-2xl border border-base-content/5 bg-base-100 py-3 shadow-lg">
                <p className="text-xs font-semibold tracking-wide text-base-content/70 uppercase">
                  Rejected
                </p>
                <p className="text-2xl font-semibold">
                  {processedRequests.filter((request) => request.status === "rejected").length}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-8">
          <PendingTable
            requests={pendingRequests}
            canManageRequests={canManageRequests}
            updatingRequestId={updatingRequestId}
            onStatusChange={handleStatusChange}
          />
          <ManageStatusTable requests={processedRequests} />
        </div>
      </div>
    </section>
  );
}
