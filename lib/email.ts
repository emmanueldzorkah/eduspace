
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendVerificationEmail(
    email: string,
    firstName: string,
    token: string
) {
    const appUrl = process.env.APP_URL;

    if (!process.env.RESEND_API_KEY || !appUrl || !process.env.EMAIL_FROM) {
        throw new Error("Email environment variables are not configured.");
    }

    const verificationUrl = new URL(
        "/verify-email",
        appUrl
    );

    verificationUrl.searchParams.set("token", token);

    const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_FROM,
        to: email,
        subject: "Verify your EduSpace account",
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #1f2937;">
        <div style="background: #101D3A; padding: 25px; text-align: center;">
          <h1 style="color: white; margin: 0;">EduSpace</h1>
        </div>

        <div style="padding: 30px 20px;">
          <h2>Hello ${escapeHtml(firstName)},</h2>

          <p>
            Thank you for registering your institution on EduSpace.
            Please verify your email address to continue with your account setup.
          </p>

          <p style="text-align: center; margin: 30px 0;">
            <a
              href="${verificationUrl.toString()}"
              style="background: #2563EB; color: white; padding: 14px 25px; text-decoration: none; border-radius: 6px; display: inline-block;"
            >
              Verify Email Address
            </a>
          </p>

          <p>This verification link expires in 24 hours.</p>

          <p>
            If you did not initiate this registration, you can ignore this email.
          </p>

          <p>Regards,<br />EduSpace Team</p>
        </div>
      </div>
    `,
    });

    if (error) {
        console.error("Resend email error:", error);
        throw new Error("Unable to send verification email.");
    }

    return data;
}

function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character];
    });
}
