import PeopleManagement from "../components/people-management";

export const instant = false;

export default async function PeoplePage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;

    return <PeopleManagement slug={slug} />;
}