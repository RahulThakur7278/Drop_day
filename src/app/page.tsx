import StoreProvider from "@/components/StoreProvider";
import DropDayApp from "@/components/DropDayApp";

export default function Home() {
  return (
    <StoreProvider>
      <DropDayApp />
    </StoreProvider>
  );
}
