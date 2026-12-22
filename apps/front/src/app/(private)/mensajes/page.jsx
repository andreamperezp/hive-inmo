import "@/styles/pages/mensajes.scss";

// Sections
// import NoChatRoomsSection from "./NoChatRoomsSection";
import ChatRoomsMessageSection from "./ChatRoomsMessageSection";

export const metadata = {
  title: "Mensajes · hive",
  description: "Tus conversaciones en hive",
};

export default function Mensajes() {
  
  return (
    <main className="hive-chats-messages">
      {/* <NoChatRoomsSection /> */}
      <ChatRoomsMessageSection />
    </main>
  );
}