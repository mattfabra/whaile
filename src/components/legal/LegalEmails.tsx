import React from "react";
import { LEGAL_EMAILS } from "@/config/legal";

export const LegalEmails: React.FC = () => (
  <>
    {LEGAL_EMAILS.map((email, i) => (
      <React.Fragment key={email}>
        {i > 0 && " e "}
        <a href={`mailto:${email}`} className="text-primary hover:underline">{email}</a>
      </React.Fragment>
    ))}
  </>
);
