"use client";

import { type TimeOffManageRequest } from "@/types";

const formatDate = (date: string | Date): string => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "UTC",
  });
};

const getLeaveLabel = (request: TimeOffManageRequest) => {
  return request.leaveType === "Other" ? request.otherLeaveType : request.leaveType;
};

interface PendingTableProps {
  requests: TimeOffManageRequest[];
  canManageRequests: boolean;
  updatingRequestId: string | null;
  onStatusChange: (requestId: string, status: "approved" | "rejected") => Promise<void>;
}

const PendingTable = ({
  requests,
  canManageRequests,
  updatingRequestId,
  onStatusChange,
}: PendingTableProps) => {
  return (
    <div className="card h-full w-full border border-base-content/5 bg-base-100 shadow-xl">
      <div className="card-body gap-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-base-content/70 uppercase">
            Needs review
          </p>
          <h2 className="card-title text-2xl font-semibold">Pending Employee Requests</h2>
        </div>

        <div className="rounded-box border border-base-200">
          <table className="table-compact table w-full">
            <thead>
              <tr className="bg-base-200 text-xs font-semibold tracking-wide text-base-content uppercase">
                <th>Employee</th>
                <th>Leave Type</th>
                <th>Date From</th>
                <th>Date To</th>
                <th>Additional Info</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-base-content/60">
                    No pending time off requests.
                  </td>
                </tr>
              ) : (
                requests.map((request) => {
                  const isUpdating = updatingRequestId === request.id;

                  return (
                    <tr key={request.id} className="text-sm">
                      <td className="align-top font-medium">{request.employeeName}</td>
                      <td className="align-top">{getLeaveLabel(request)}</td>
                      <td className="align-top whitespace-nowrap text-base-content/80">
                        {formatDate(request.startDate)}
                      </td>
                      <td className="align-top whitespace-nowrap text-base-content/80">
                        {formatDate(request.endDate)}
                      </td>
                      <td className="align-top break-words text-base-content/80">
                        {request.comments || "—"}
                      </td>
                      <td className="align-top">
                        {canManageRequests ? (
                          <div className="flex flex-wrap justify-center gap-2">
                            <button
                              type="button"
                              className="btn btn-xs btn-success"
                              onClick={() => void onStatusChange(request.id, "approved")}
                              disabled={isUpdating}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline btn-error"
                              onClick={() => void onStatusChange(request.id, "rejected")}
                              disabled={isUpdating}
                            >
                              Decline
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-medium tracking-wide text-base-content/60 uppercase">
                            Read only
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PendingTable;
