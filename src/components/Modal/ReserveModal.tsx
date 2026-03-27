import { RootState } from "../../Redux/store";
import { useDispatch, useSelector } from "react-redux";
import { setSelectedValue } from "../../Redux/slices/selectedValueSlice";

interface ReserveButtonProps {
  onClick?: () => void;
}

const ReserveModal: React.FC<ReserveButtonProps> = ({ onClick }) => {
  const dispatch = useDispatch();
  const selectedValue = useSelector((state: RootState) => state.selectedValue);

  const setMode = (v: 1 | 2) => {
    dispatch(setSelectedValue(v));
  };

  return (
    <>
      <p className="text-neutral-400 text-center text-sm mb-3">وضع اللاعبين</p>
      <div className="flex w-full gap-3 justify-center">
        <button
          type="button"
          onClick={() => setMode(1)}
          className={`flex-1 rounded-lg py-3 font-semibold transition ${
            selectedValue === 1
              ? "bg-blue-600 text-white"
              : "bg-neutral-700 text-neutral-300 hover:bg-neutral-600"
          }`}
        >
          فردي
        </button>
        <button
          type="button"
          onClick={() => setMode(2)}
          className={`flex-1 rounded-lg py-3 font-semibold transition ${
            selectedValue === 2
              ? "bg-blue-600 text-white"
              : "bg-neutral-700 text-neutral-300 hover:bg-neutral-600"
          }`}
        >
          ثنائي
        </button>
      </div>
      <p className="text-white text-center font-semibold text-lg mt-4">
        المختار: {selectedValue === 1 ? "فردي" : "ثنائي"}
      </p>
      <button
        onClick={onClick}
        id="save"
        type="button"
        className="btn mt-4 w-full bg-neutral-500 hover:bg-blue-600 text-white font-semibold py-2 rounded"
      >
        بدء الجلسة
      </button>
    </>
  );
};

export default ReserveModal;
