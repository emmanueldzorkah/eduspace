import AcceptInvitationForm from "./accept-invitation-form";

export const instant = false;

export default async function AcceptInvitationPage({
    searchParams,
}: {
    searchParams: Promise<{ token?: string | string[] }>;
}) {
    const params = await searchParams;
    const token = typeof params.token === "string" ? params.token : "";

    return <AcceptInvitationForm token={token} />;
}