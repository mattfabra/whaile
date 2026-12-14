
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogTrigger } from "@/components/ui/responsive-dialog";
import { LendingDialog } from "@/components/lending/LendingDialog";
import { useLanguage } from "@/contexts/LanguageContext";

export function LendingPageHeader() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  
  return (
    <>
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        {t("common.back")}
      </Button>
      
      <h1 className="text-3xl font-bold mb-6">{t("lendingPage.title")}</h1>
      
      <Dialog>
        <DialogTrigger asChild>
          <Button size="lg" className="mb-8">
            {t("lendingPage.manage")}
          </Button>
        </DialogTrigger>
        <LendingDialog />
      </Dialog>
    </>
  );
}
