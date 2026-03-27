import { useCallback, useEffect, useState } from "react";

import toast from "react-hot-toast";

import Ops from "../components/Ops";
import Header from "../components/Header";
import Button from "../components/Button";
import PasswordInput from "../components/PasswordInput";

import { confirmPassword } from "../functions/confirmByPass";

import { IPC } from "../../common/constants";
import { pricingApi } from "../services/api";
import type { PricingMatrix } from "../types";

function Admin() {
  const [cPass, setCPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [passValue, setPassValue] = useState("");
  const [deleteValue, setDeleteValue] = useState("");
  const [pricing, setPricing] = useState<PricingMatrix>({
    PS4: { single: 20, dual: 25 },
    PS5: { single: 25, dual: 30 },
  });

  const commonInputStyles = "p-2 bg-neutral-800 rounded-lg text-white w-5/6 max-w-md";
  const commonButtonStyles = "w-96 max-w-full rounded-md";
  const commonOpsStyles = "flex flex-col p-2 m-1 gap-2 items-center";

  const loadPricing = useCallback(async () => {
    try {
      const p = await pricingApi.get();
      setPricing({
        PS4: p.PS4 ?? { single: 20, dual: 25 },
        PS5: p.PS5 ?? { single: 25, dual: 30 },
      });
    } catch {
      toast.error("تعذر تحميل الأسعار");
    }
  }, []);

  useEffect(() => {
    loadPricing();
  }, [loadPricing]);

  const deleteOp = async (psName: string, password: string) => {
    if (await confirmPassword(password)) {
      window.ipcRenderer
        .invoke(IPC.Delete, { PlayStationName: psName })
        .then((res) => {
          if (res.code === 1) {
            toast.success("تم حذف الجهاز");
          } else {
            toast.error("خطأ");
          }
        });
    } else {
      toast.error("كلمة المرور غير صحيحة");
    }
  };

  const resetOp = async (password: string) => {
    if (await confirmPassword(password)) {
      window.ipcRenderer.invoke(IPC.Reset).then((res) => {
        if (res.code === 1) {
          toast.success("تم مسح جميع البيانات");
        } else {
          toast.error("خطأ");
        }
      });
    } else {
      toast.error("كلمة المرور غير صحيحة");
    }
  };

  const savePricing = async (password: string) => {
    if (!(await confirmPassword(password))) {
      toast.error("كلمة المرور غير صحيحة");
      return;
    }
    if (
      pricing.PS4.single <= 0 ||
      pricing.PS4.dual <= 0 ||
      pricing.PS5.single <= 0 ||
      pricing.PS5.dual <= 0
    ) {
      toast.error("جميع الأسعار يجب أن تكون أكبر من صفر");
      return;
    }
    try {
      const current = await pricingApi.get();
      await pricingApi.set({
        ...current,
        PS4: pricing.PS4,
        PS5: pricing.PS5,
      });
      toast.success("تم حفظ الأسعار");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطأ");
    }
  };

  const updatePasswordOp = async (
    oldPassword: string,
    password: string,
    cPassword: string
  ) => {
    if (await confirmPassword(oldPassword)) {
      if (password === cPassword) {
        window.ipcRenderer
          .invoke(IPC.UpdataPassword, { newPassword: password })
          .then((res) => {
            if (res.code === 1) {
              toast.success("تم تحديث كلمة المرور");
            } else {
              toast.error("خطأ");
            }
          });
      } else {
        toast.error("كلمتا المرور غير متطابقتين");
        return false;
      }
    } else {
      toast.error("كلمة المرور القديمة غير صحيحة");
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg">
        <div className="mb-2 text-center">
          <h1 className="text-3xl font-semibold text-white">الإعدادات</h1>
          <p className="text-neutral-600 text-lg m-2">
            عدّل الإعدادات عندما لا توجد جلسات نشطة لتجنب المشاكل.
          </p>
        </div>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-t to-black from-neutral-900 rounded-t-none rounded-b-lg">
        <Ops title="أسعار التشغيل (ساعة)">
          <div className={commonOpsStyles}>
            <p className="text-neutral-500 text-sm text-center px-2">
              يُحفظ في التخزين المحلي ويُستخدم لحساب تكلفة الجلسة (فردي / ثنائي).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
              <label className="flex flex-col gap-1 text-neutral-400 text-sm">
                PS4 فردي
                <input
                  type="number"
                  min={1}
                  step={1}
                  className={commonInputStyles}
                  value={pricing.PS4.single}
                  onChange={(e) =>
                    setPricing((p) => ({
                      ...p,
                      PS4: { ...p.PS4, single: parseFloat(e.target.value) || 0 },
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-1 text-neutral-400 text-sm">
                PS4 ثنائي
                <input
                  type="number"
                  min={1}
                  step={1}
                  className={commonInputStyles}
                  value={pricing.PS4.dual}
                  onChange={(e) =>
                    setPricing((p) => ({
                      ...p,
                      PS4: { ...p.PS4, dual: parseFloat(e.target.value) || 0 },
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-1 text-neutral-400 text-sm">
                PS5 فردي
                <input
                  type="number"
                  min={1}
                  step={1}
                  className={commonInputStyles}
                  value={pricing.PS5.single}
                  onChange={(e) =>
                    setPricing((p) => ({
                      ...p,
                      PS5: { ...p.PS5, single: parseFloat(e.target.value) || 0 },
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-1 text-neutral-400 text-sm">
                PS5 ثنائي
                <input
                  type="number"
                  min={1}
                  step={1}
                  className={commonInputStyles}
                  value={pricing.PS5.dual}
                  onChange={(e) =>
                    setPricing((p) => ({
                      ...p,
                      PS5: { ...p.PS5, dual: parseFloat(e.target.value) || 0 },
                    }))
                  }
                />
              </label>
            </div>
            <PasswordInput
              label="تأكيد بكلمة المرور"
              value={passValue}
              onChange={(e) => setPassValue(e.target.value)}
            />
            <Button
              className={`bg-green-700 ${commonButtonStyles}`}
              onClick={() => savePricing(passValue)}
            >
              حفظ الأسعار
            </Button>
          </div>
        </Ops>
        <Ops title="حذف جهاز">
          <div className={commonOpsStyles}>
            <input
              type="text"
              name="delete"
              placeholder="مثال: PS4-R1"
              className={commonInputStyles}
              value={deleteValue}
              onChange={(e) => setDeleteValue(e.target.value)}
            />
            <PasswordInput
              label="تأكيد بكلمة المرور"
              value={passValue}
              onChange={(e) => setPassValue(e.target.value)}
            />
            <Button
              className={`bg-red-700 ${commonButtonStyles}`}
              onClick={() => deleteOp(deleteValue, passValue)}
            >
              حذف
            </Button>
          </div>
        </Ops>
        <Ops title="تحديث كلمة المرور">
          <div className={commonOpsStyles}>
            <PasswordInput
              label="كلمة المرور الحالية"
              onChange={(e) => setPassValue(e.target.value)}
              value={passValue}
            />
            <PasswordInput
              label="كلمة المرور الجديدة"
              onChange={(e) => setNewPass(e.target.value)}
              value={newPass}
            />
            <PasswordInput
              label="تأكيد كلمة المرور الجديدة"
              onChange={(e) => setCPass(e.target.value)}
              value={cPass}
            />
            <Button
              className={`bg-green-700 ${commonButtonStyles}`}
              onClick={() => updatePasswordOp(passValue, newPass, cPass)}
            >
              تحديث
            </Button>
          </div>
        </Ops>
        <Ops title="إعادة ضبط كامل">
          <div className={commonOpsStyles}>
            <PasswordInput
              label="تأكيد بكلمة المرور"
              value={passValue}
              onChange={(e) => setPassValue(e.target.value)}
            />
            <Button
              className={`bg-red-700 ${commonButtonStyles}`}
              onClick={() => resetOp(passValue)}
            >
              مسح كل شيء
            </Button>
          </div>
        </Ops>
      </div>
    </div>
  );
}

export default Admin;
