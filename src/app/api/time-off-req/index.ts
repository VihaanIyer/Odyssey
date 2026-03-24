"use server";

import { prisma } from "@/lib/prisma";
import { userHasPermission } from "@/services";
import type { TimeOffManageRequest, TimeOffRequestStatus, UserMetadata } from "@/types";

export interface SubmitTimeOffRequest {
  id: string;
  leaveType: string;
  otherLeaveType: string;
  startDate: string;
  endDate: string;
  comments: string;
  approved: boolean;
}

export interface UpdateTimeOffRequestStatusInput {
  requestId: string;
  status: Exclude<TimeOffRequestStatus, "pending">;
  actor: UserMetadata | null;
}

const buildEmployeeName = (employee: {
  employeeFirstName: string | null;
  employeeLastName: string | null;
}) => {
  return `${employee.employeeFirstName ?? ""} ${employee.employeeLastName ?? ""}`.trim() || "Unknown";
};

export async function SubmitTimeOff(data: SubmitTimeOffRequest) {
  return await prisma.timeOffRequest.create({
    data: {
      employeeId: data.id,
      leaveType: data.leaveType,
      otherLeaveType: data.otherLeaveType,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      comments: data.comments,
      approved: false,
      status: "pending",
    },
  });
}

export async function FetchTimeOff(id: string) {
  return await prisma.timeOffRequest.findMany({
    where: {
      employeeId: {
        equals: id,
      },
    },
    orderBy: {
      startDate: "desc",
    },
  });
}

export async function FetchAllTimeOffRequests(
  actor: UserMetadata | null,
): Promise<TimeOffManageRequest[]> {
  if (!userHasPermission(actor, "view_all_time_off")) {
    throw new Error("You do not have permission to view all time off requests.");
  }

  const requests = await prisma.timeOffRequest.findMany({
    include: {
      UserMetadata: {
        select: {
          employeeFirstName: true,
          employeeLastName: true,
        },
      },
    },
    orderBy: {
      startDate: "asc",
    },
  });

  return requests.map((request) => ({
    ...request,
    employeeName: buildEmployeeName(request.UserMetadata),
    requestedAt: request.startDate,
  }));
}

export async function UpdateTimeOffRequestStatus({
  requestId,
  status,
  actor,
}: UpdateTimeOffRequestStatusInput) {
  if (!userHasPermission(actor, "approve_time_off")) {
    throw new Error("You do not have permission to update time off requests.");
  }

  return await prisma.timeOffRequest.update({
    where: {
      id: requestId,
    },
    data: {
      approved: status === "approved",
      status,
    },
  });
}
