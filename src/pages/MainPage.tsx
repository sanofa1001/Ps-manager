import Header from "../components/Header";
import ListItem from "../components/ListItem";
import Content from "../components/PageContent";

import { labels } from "../../common/constants";
import imagePath from "../../src/assets/logo.png";

import { useAvailabilityToggle } from "../hooks/useAvailabilityToggle";

const MainPage = () => {
  const { showAvailable, toggleShowAvailable } = useAvailabilityToggle(true);

  const currentName = showAvailable
    ? labels.availablePlayStations
    : labels.busyPlayStations;
  const oppositeName = showAvailable
    ? labels.busyPlayStations
    : labels.availablePlayStations;

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg">
        <div className="mb-2 flex flex-col justify-between items-center">
          <div className="flex  grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 mt-4">
            <ListItem
              image={imagePath}
              name={oppositeName}
              onToggleClick={toggleShowAvailable}
            />
          </div>
        </div>
      </Header>
      <div className="flex shrink-0 justify-between px-1 pb-2">
        <h1 className="text-white text-2xl font-semibold">{currentName}</h1>
      </div>
      <div className="min-h-0 flex-1 flex flex-col">
        <Content showAvailable={showAvailable} />
      </div>
    </div>
  );
};

export default MainPage;
