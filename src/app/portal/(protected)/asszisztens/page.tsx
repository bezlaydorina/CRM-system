import { PageHeader } from "@/components/ui";
import { AssistantChat } from "@/components/portal/assistant-chat";

export default function AssistantPage() {
  return (
    <div>
      <PageHeader title="Bezlay Solutions asszisztens" subtitle="A saját adataidra (projektek, riportok, leadek) válaszol" />
      <AssistantChat />
    </div>
  );
}
