import { Playstation } from "../types";
import REButton, { ButtonAction } from "./REButton";
import imagePath from "../../src/assets/photo1.jpg";
import { useDeviceTimer } from "../hooks/useDeviceTimer";
import { devicesApi } from "../services/api";
import toast from "react-hot-toast";

interface CardProps {
  ps: Playstation;
  className?: string;
  onReserve: () => void;
  onEnd: () => void;
  onDeviceUpdated?: () => void;
}

function statusLabel(ps: Playstation): string {
  const s =
    ps.DeviceStatus ??
    (Number(ps.IsAvailable) === 1 ? "available" : "busy");
  if (s === "maintenance") return "صيانة";
  if (s === "busy") return "مشغول";
  return "متاح";
}

const Card: React.FC<CardProps> = ({ ps, onReserve, onEnd, onDeviceUpdated }) => {
  const status =
    ps.DeviceStatus ??
    (Number(ps.IsAvailable) === 1 ? "available" : "busy");
  const isBusy = status === "busy";
  const isMaintenance = status === "maintenance";
  const { label, isPaused } = useDeviceTimer(ps.PlayStationID, isBusy);

  const onPauseResume = async () => {
    try {
      if (isPaused) {
        await devicesApi.timerResume(ps.PlayStationID);
      } else {
        await devicesApi.timerPause(ps.PlayStationID);
      }
    } catch {
      toast.error("خطأ في المؤقت");
    }
  };

  return (
    <div
      className="
        relative
        group
        flex
        flex-col
        justify-center
        items-center
        rounded-md
        overflow-hidden
        gap-x-4
        bg-neutral-400/5
        cursor-pointer
        hover:bg-neutral-400/10
        transition
        p-3
    "
    >
      <div
        className="
       relative
       aspect-square
       w-full
       h-full
       rounded-md
       overflow-hidden
      "
      >
        <img className="object-cover" src={imagePath} alt="" />
      </div>
      <div
        className="
        flex
        flex-col
        items-start
        w-full
        pt-4
        gap-y-1
      "
      >
        <p className="font-semibold truncate w-full">{ps.PlayStationName}</p>
        <p className="text-neutral-400 text-sm pb-1 w-full truncate">
          {ps.PlayStationType} — {statusLabel(ps)}
        </p>
        {isBusy && (
          <div className="text-amber-200 text-sm w-full">
            المؤقت: {label} {isPaused ? "(متوقف)" : ""}
          </div>
        )}
      </div>
      {isBusy && (
        <div className="absolute bottom-32 flex gap-2">
          <button
            type="button"
            className="btn btn-xs bg-neutral-700 text-white"
            onClick={(e) => {
              e.stopPropagation();
              void onPauseResume();
            }}
          >
            {isPaused ? "استئناف" : "إيقاف مؤقت"}
          </button>
        </div>
      )}
      <div className="absolute bottom-24 flex justify-center items-center flex-col gap-2 w-full px-1">
        {!isMaintenance && (
          <REButton
            action={isBusy ? ButtonAction.End : ButtonAction.Reserve}
            title={
              isBusy
                ? `إنهاء ${ps.PlayStationName}`
                : `حجز ${ps.PlayStationName}`
            }
            description={
              isBusy ? "عرض التكلفة وإنهاء الجلسة" : "اختر عدد اللاعبين"
            }
            onClick={isBusy ? onEnd : onReserve}
            psID={ps.PlayStationID}
          />
        )}
        {isMaintenance && (
          <span className="text-neutral-500 text-sm">الجهاز في الصيانة</span>
        )}
        {!isBusy && (
          <select
            className="select select-xs bg-neutral-800 text-white max-w-full mt-1"
            value={isMaintenance ? "maintenance" : "available"}
            onChange={async (e) => {
              const v = e.target.value as "available" | "maintenance";
              try {
                await devicesApi.setStatus(ps.PlayStationID, v);
                toast.success("تم تحديث حالة الجهاز");
                onDeviceUpdated?.();
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "خطأ");
              }
            }}
          >
            <option value="available">متاح</option>
            <option value="maintenance">صيانة</option>
          </select>
        )}
      </div>
    </div>
  );
};

export default Card;
