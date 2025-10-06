import { Auth as SupabaseAuth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Session } from "@supabase/supabase-js";
import { useToast } from "@/hooks/use-toast";

const Auth = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        navigate("/");
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === "SIGNED_IN" && session) {
        toast({
          title: "Welcome back!",
          description: "You've been signed in successfully.",
        });
        navigate("/");
      } else if (event === "USER_UPDATED") {
        toast({
          title: "Success",
          description: "Your account has been updated.",
        });
      } else if (event === "PASSWORD_RECOVERY") {
        toast({
          title: "Check your email",
          description: "Password recovery link has been sent.",
        });
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, toast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Mood Map</h1>
          <p className="text-gray-600">Sign in to analyze sentiment</p>
        </div>
        
        <div className="bg-white rounded-lg shadow-xl p-8">
          <SupabaseAuth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: "#8B5CF6",
                    brandAccent: "#7C3AED",
                  },
                },
              },
            }}
            providers={[]}
            redirectTo={window.location.origin}
            localization={{
              variables: {
                sign_in: {
                  email_label: "Email address",
                  password_label: "Password",
                  button_label: "Sign in",
                  loading_button_label: "Signing in...",
                  social_provider_text: "Sign in with {{provider}}",
                  link_text: "Already have an account? Sign in",
                  email_input_placeholder: "Your email address",
                  password_input_placeholder: "Your password",
                },
                sign_up: {
                  email_label: "Email address",
                  password_label: "Password",
                  button_label: "Sign up",
                  loading_button_label: "Signing up...",
                  social_provider_text: "Sign up with {{provider}}",
                  link_text: "Don't have an account? Sign up",
                  email_input_placeholder: "Your email address",
                  password_input_placeholder: "Your password",
                  confirmation_text: "Check your email for the confirmation link",
                },
                forgotten_password: {
                  email_label: "Email address",
                  button_label: "Send reset password instructions",
                  loading_button_label: "Sending...",
                  link_text: "Forgot your password?",
                  confirmation_text: "Check your email for the password reset link",
                },
              },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Auth;
