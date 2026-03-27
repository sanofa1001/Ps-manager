import { Key, useEffect } from "react";

import { Playstation } from "../types";

import Card from "./Card";

import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "../Redux/store";
import { usePlaystations } from "../hooks/usePlaystations";

interface ContentProps {
  showAvailable: boolean;
}

const Content: React.FC<ContentProps> = ({ showAvailable }) => {
  const { playstations, getAllPlaystations, reserveSession, endSession } =
    usePlaystations();

  useEffect(() => {
    getAllPlaystations();
  }, []);

  const selectedValue = useSelector((state: RootState) => state.selectedValue);

  const filteredPlaystations = playstations.filter((ps) => {
    const status =
      ps.DeviceStatus ??
      (Number(ps.IsAvailable) === 1 ? "available" : "busy");
    if (showAvailable) return status === "available" || status === "maintenance";
    return status === "busy";
  });

  const handleReserve = async (PlayStationID: Key | number) => {
    const mode = selectedValue === 2 ? 2 : 1;
    const r = await reserveSession(PlayStationID, mode);
    if (r.ok) toast.success("تم بدء الجلسة");
    else toast.error(r.msg ?? "حدث خطأ");
  };

  const handleEnd = async (PlayStationID: Key | number) => {
    const r = await endSession(PlayStationID);
    if (!r.ok) toast.error(r.msg ?? "حدث خطأ");
  };

  return (
    <div className="min-h-0 flex-1 bg-gradient-to-b from-black to-neutral-900 rounded-t-none rounded-b-lg overflow-y-auto">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-8 gap-4 mt-4">
        {filteredPlaystations.map((playstation: Playstation) => (
          <Card
            key={playstation.PlayStationID}
            ps={playstation}
            onReserve={() => handleReserve(playstation.PlayStationID)}
            onEnd={() => handleEnd(playstation.PlayStationID)}
            onDeviceUpdated={getAllPlaystations}
          />
        ))}
      </div>
    </div>
  );
};

export default Content;
