import { Key, useEffect, useState } from 'react';

import { RootState } from '../Redux/store';
import { useDispatch, useSelector } from 'react-redux';
import { setPlaystations, addPlaystation } from '../Redux/slices/playstationSlice';

import { Playstation, PlaystationType } from '../types';
import { IPC } from '../../common/constants';

export const usePlaystations = () => {
  const dispatch = useDispatch();
  const playstations = useSelector((state: RootState) => state.playstation.playstations);
  const [dataChanged, setDataChanged] = useState(false);

  useEffect(() => {
    const cleanup = () => {
      // Remove listeners or do cleanup if needed
    };

    // Fetch data and set up listeners when the component mounts
    getAllPlaystations();

    return cleanup; // This function will be called when the component unmounts
  }, []);

  useEffect(() => {
    if (dataChanged) {
      getAllPlaystations();
      setDataChanged(false);
    }
  }, [dataChanged]);

  const getAllPlaystations = async () => {
    try {
      const playstations = await window.ipcRenderer.invoke(IPC.getAllPlaystations);
      if (Array.isArray(playstations)) {
        dispatch(setPlaystations(playstations as Playstation[]));
      }
    } catch (error) {
      console.error('Error getting playstations:', error);
    }
  };

  const createPlaystation = async (PlayStationType: PlaystationType) => {
    try {
      const result = await window.ipcRenderer.invoke(IPC.createPlaystation, { PlayStationType });
      if (result.code === 1 && result.msg && typeof result.msg === 'object') {
        dispatch(addPlaystation(result.msg as Playstation));
        setDataChanged(true);
      } else {
        console.error('Error creating PlayStation:', result.msg);
      }
    } catch (error) {
      console.error('Error creating PlayStation:', error);
    }
  };

  const reserveSession = async (
    PlayStationID: Key | number,
    PlayersNumber: number
  ): Promise<{ ok: boolean; msg?: string }> => {
    try {
      const result = await window.ipcRenderer.invoke(IPC.Reserve, {
        PlayersNumber,
        PlayStationID,
      });
      if (result.code === 1) {
        setDataChanged(true);
        return { ok: true };
      }
      const msg =
        typeof result.msg === 'string' ? result.msg : 'تعذر بدء الجلسة';
      return { ok: false, msg };
    } catch {
      return { ok: false, msg: 'حدث خطأ' };
    }
  };

  const endSession = async (
    PlayStationID: Key | number
  ): Promise<{ ok: boolean; msg?: string }> => {
    try {
      const result = await window.ipcRenderer.invoke(IPC.End, { PlayStationID });
      if (result.code === 1) {
        setDataChanged(true);
        return { ok: true };
      }
      const msg =
        typeof result.msg === 'string' ? result.msg : 'تعذر إنهاء الجلسة';
      return { ok: false, msg };
    } catch {
      return { ok: false, msg: 'حدث خطأ' };
    }
  };

  return { playstations, getAllPlaystations, createPlaystation, reserveSession, endSession };
};
