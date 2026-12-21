using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace Testimonials.Api.Spaces;

public static partial class Slug
{
    public const string Pattern = "^[a-z0-9](?:[a-z0-9-]{1,58})[a-z0-9]$";
    private const int MaxBaseLength = 50; // Leaves room for a "-2" style ending.

    /// <summary>"Crème & Cakes!" becomes "creme-cakes". Titles without Latin letters get a random name.</summary>
    public static string FromTitle(string title)
    {
        var plain = string.Concat(title.Normalize(NormalizationForm.FormD)
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark));
        var slug = NotAllowed().Replace(plain.ToLowerInvariant(), "-").Trim('-');
        if (slug.Length > MaxBaseLength) slug = slug[..MaxBaseLength].Trim('-');
        return slug.Length >= 3 ? slug : $"space-{RandomNumberGenerator.GetString("abcdefghjkmnpqrstuvwxyz23456789", 6)}";
    }

    /// <summary>Adds the lowest free number if the slug is taken: "cakes", "cakes-2", "cakes-3".</summary>
    public static string MakeUnique(string slug, IReadOnlySet<string> taken)
    {
        if (!taken.Contains(slug)) return slug;
        var number = 2;
        while (taken.Contains($"{slug}-{number}")) number++;
        return $"{slug}-{number}";
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NotAllowed();
}
