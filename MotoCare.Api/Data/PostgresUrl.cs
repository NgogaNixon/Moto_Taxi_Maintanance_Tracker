namespace MotoCare.Api.Data;

public static class PostgresUrl
{
    public static string ToConnectionString(string url)
    {
        if (!url.StartsWith("postgres"))
            return url;

        var uri = new Uri(url);
        var user = uri.UserInfo.Split(':', 2);
        var username = Uri.UnescapeDataString(user[0]);
        var password = user.Length > 1 ? Uri.UnescapeDataString(user[1]) : "";
        var port = uri.Port > 0 ? uri.Port : 5432;
        var database = uri.AbsolutePath.TrimStart('/');

        return $"Host={uri.Host};Port={port};Database={database};Username={username};Password={password};SSL Mode=Prefer";
    }
}
