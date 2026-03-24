import Error from "@/components/Error";
import TimeOffRequestsPage from "@/components/hrservices/time-off/manage-requests/page";
import { prisma } from "@/lib/prisma";
import { userHasPermission } from "@/services";
import { getUser } from "@/utils/supabase/server";

export default async function ManageRequestsRoute() {
  const user = (await getUser())!;

  const userMetadata = await prisma.userMetadata.findUnique({
    where: { id: user.id },
  });

  if (!userMetadata) {
    return <Error message={`User not found, please try again!\n`} />;
  }

  if (!userHasPermission(userMetadata, "view_all_time_off")) {
    return <Error message="You do not have access to view all time off requests." />;
  }

  return <TimeOffRequestsPage userMetadata={userMetadata} />;
}
