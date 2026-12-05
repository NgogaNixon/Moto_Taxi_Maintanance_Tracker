namespace MotoCare.Api.Security;

public static class PasswordRules
{
    private static readonly string[] CommonWords =
    {
        "password", "123456", "qwerty", "letmein", "welcome", "iloveyou", "motocare"
    };

    public static string? Check(string password, string email)
    {
        if (password.Length < 12)
            return "Password must be at least 12 characters.";

        if (password.Length > 100)
            return "Password must be 100 characters or fewer.";

        if (!password.Any(char.IsLower))
            return "Password needs a lowercase letter.";

        if (!password.Any(char.IsUpper))
            return "Password needs an uppercase letter.";

        if (!password.Any(char.IsDigit))
            return "Password needs a number.";

        if (password.All(char.IsLetterOrDigit))
            return "Password needs a symbol, such as ! @ # $ or ?.";

        var lower = password.ToLower();

        if (CommonWords.Any(word => lower.Contains(word)))
            return "This password contains a very common word. Choose another one.";

        var emailName = email.Split('@')[0].ToLower();
        if (emailName.Length >= 3 && lower.Contains(emailName))
            return "Password must not contain the name part of your email.";

        return null;
    }
}