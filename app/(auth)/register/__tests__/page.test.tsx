import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RegisterPage from "../page";
import { useRegister } from "@/lib/hooks/authHooks";

jest.mock("@/lib/hooks/authHooks", () => ({
  useRegister: jest.fn(),
}));

jest.mock("next-intl", () => ({
  useTranslations: () => {
    const translations: Record<string, string> = {
      error: "Error",
      createAccount: "Create Account",
      creatingAccount: "Creating Account...",
      submit: "Register",
      name: "First Name",
      surname: "Last Name",
      email: "Email",
      password: "Password",
      confirmPassword: "Confirm Password",
      hasAccount: "Already have an account?",
      loginLink: "Login here",
      acceptPrivacyNotice: "I have read the <link>Privacy Notice</link>",
      acceptTermsOfUse: "I agree to the <link>Terms of Use</link>",
      "placeholders.email": "you@std.iyte.edu.tr",
      "placeholders.password": "Enter your password",
      "placeholders.name": "Your name",
      "placeholders.surname": "Your surname",
      "errors.generic": "Unexpected error",
      "errors.passwordMismatch": "Passwords do not match",
      "errors.invalidEmailDomain":
        "Only @std.iyte.edu.tr or @iyte.edu.tr email addresses are allowed",
      "errors.passwordMin": "Password must be at least 8 characters",
      "errors.passwordLowercase":
        "Password must contain at least one lowercase letter",
      "errors.passwordUppercase":
        "Password must contain at least one uppercase letter",
      "errors.passwordDigit": "Password must contain at least one number",
      "errors.passwordSpecial":
        "Password must contain at least one special character",
      "errors.acceptPrivacyNoticeRequired":
        "You must confirm that you have read the Privacy Notice to continue",
      "errors.acceptTermsOfUseRequired":
        "You must accept the Terms of Use to continue",
    };

    const translate = (key: string) => translations[key] ?? key;
    translate.rich = (
      key: string,
      values?: {
        link?: (chunks: React.ReactNode) => React.ReactNode;
      }
    ) => {
      const raw = translations[key] ?? key;
      const match = raw.match(/^(.*?)<link>(.*?)<\/link>(.*)$/);
      if (!match || !values?.link) {
        return raw;
      }
      const [, prefix, linkText, suffix] = match;
      return (
        <>
          {prefix}
          {values.link(linkText)}
          {suffix}
        </>
      );
    };
    return translate;
  },
}));

jest.mock("next/link", () => {
  const MockLink = ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => {
    return <a href={href}>{children}</a>;
  };
  MockLink.displayName = "MockLink";
  return MockLink;
});

const mockUseRegister = jest.mocked(useRegister);

// The component only reads `mutate`, `isPending`, and `error`, so we provide a
// partial mock and cast it to the full mutation result in one place.
const mockRegisterResult = (
  overrides: Partial<ReturnType<typeof useRegister>> = {}
) =>
  ({
    mutate: jest.fn(),
    isPending: false,
    error: null,
    ...overrides,
  }) as ReturnType<typeof useRegister>;

describe("RegisterPage", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    jest.clearAllMocks();
  });

  const renderRegisterPage = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <RegisterPage />
      </QueryClientProvider>
    );
  };

  const fillValidFields = () => {
    fireEvent.change(screen.getByPlaceholderText(/your name/i), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByPlaceholderText(/your surname/i), {
      target: { value: "Lovelace" },
    });
    fireEvent.change(screen.getByPlaceholderText(/you@std\.iyte\.edu\.tr/i), {
      target: { value: "ada@std.iyte.edu.tr" },
    });
    const [passwordInput, passwordConfirmInput] = screen.getAllByPlaceholderText(
      /enter your password/i
    );
    fireEvent.change(passwordInput, { target: { value: "Password123!" } });
    fireEvent.change(passwordConfirmInput, {
      target: { value: "Password123!" },
    });
  };

  it("renders both consent checkboxes with links to /privacy and /terms", () => {
    mockUseRegister.mockReturnValue(mockRegisterResult());

    renderRegisterPage();

    expect(screen.getByLabelText(/privacy notice/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/terms of use/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy notice/i })).toHaveAttribute(
      "href",
      "/privacy"
    );
    expect(screen.getByRole("link", { name: /terms of use/i })).toHaveAttribute(
      "href",
      "/terms"
    );
  });

  it("blocks submission and shows linked errors when consent boxes are unchecked", async () => {
    const mockMutate = jest.fn();
    mockUseRegister.mockReturnValue(mockRegisterResult({ mutate: mockMutate }));

    renderRegisterPage();
    fillValidFields();
    fireEvent.click(screen.getByRole("button", { name: /^register$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "You must confirm that you have read the Privacy Notice to continue"
        )
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("You must accept the Terms of Use to continue")
    ).toBeInTheDocument();
    expect(mockMutate).not.toHaveBeenCalled();

    const privacyCheckbox = screen.getByLabelText(/privacy notice/i);
    const termsCheckbox = screen.getByLabelText(/terms of use/i);
    expect(privacyCheckbox).toHaveAttribute(
      "aria-describedby",
      "acceptPrivacyNotice-error"
    );
    expect(termsCheckbox).toHaveAttribute(
      "aria-describedby",
      "acceptTermsOfUse-error"
    );
    expect(document.getElementById("acceptPrivacyNotice-error")).toHaveTextContent(
      "You must confirm that you have read the Privacy Notice to continue"
    );
    expect(document.getElementById("acceptTermsOfUse-error")).toHaveTextContent(
      "You must accept the Terms of Use to continue"
    );
  });

  it("submits with both consent fields when both boxes are checked", async () => {
    const mockMutate = jest.fn();
    mockUseRegister.mockReturnValue(mockRegisterResult({ mutate: mockMutate }));

    renderRegisterPage();
    fillValidFields();
    fireEvent.click(screen.getByLabelText(/privacy notice/i));
    fireEvent.click(screen.getByLabelText(/terms of use/i));
    fireEvent.click(screen.getByRole("button", { name: /^register$/i }));

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalledWith({
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@std.iyte.edu.tr",
        password: "Password123!",
        acceptPrivacyNotice: true,
        acceptTermsOfUse: true,
      });
    });
  });
});
