using System.Text.RegularExpressions;

namespace Testimonials.Api.Submissions;

public interface IPhotoStorage
{
    /// <summary>Stores the photo and returns its key, or null if it isn't a JPG, PNG or WebP image.</summary>
    Task<string?> SaveAsync(IFormFile photo, CancellationToken ct = default);

    /// <summary>The photo and its content type, or null if there is none.</summary>
    (Stream Content, string ContentType)? Open(string key);

    void Delete(string? key);
}

/// <summary>Keeps photos in a local folder that isn't served directly.</summary>
public partial class DiskPhotoStorage(IConfiguration configuration, IHostEnvironment environment, ILogger<DiskPhotoStorage> logger) : IPhotoStorage
{
    private readonly string _folder = Path.GetFullPath(configuration["Uploads:Path"] ?? "uploads", environment.ContentRootPath);

    public async Task<string?> SaveAsync(IFormFile photo, CancellationToken ct = default)
    {
        await using var source = photo.OpenReadStream();
        var header = new byte[12];
        var length = await source.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, ct);
        if (length < header.Length || ExtensionOf(header) is not { } extension) return null;

        Directory.CreateDirectory(_folder);
        var key = $"{Guid.NewGuid():N}.{extension}";
        source.Position = 0;
        try
        {
            await using var target = File.Create(Path.Combine(_folder, key));
            await source.CopyToAsync(target, ct);
        }
        catch
        {
            Delete(key); // Half a photo, for example because the customer went offline.
            throw;
        }
        return key;
    }

    public (Stream Content, string ContentType)? Open(string key)
    {
        if (!KeyFormat().IsMatch(key)) return null;
        var path = Path.Combine(_folder, key);
        if (!File.Exists(path)) return null;
        var extension = Path.GetExtension(key)[1..];
        // Shares delete access, so a photo can be deleted while someone is loading it.
        return (new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete), extension == "jpg" ? "image/jpeg" : $"image/{extension}");
    }

    public void Delete(string? key)
    {
        if (key is null || !KeyFormat().IsMatch(key)) return;
        try { File.Delete(Path.Combine(_folder, key)); }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            // The testimonial is already gone, so failing the request wouldn't help anyone.
            logger.LogError(error, "Couldn't delete photo {Key}. Delete it by hand.", key);
        }
    }

    /// <summary>Goes by the file's contents, because names and content types can be anything.</summary>
    private static string? ExtensionOf(ReadOnlySpan<byte> header) => header switch
    {
        _ when header.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]) => "jpg",
        _ when header.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) => "png",
        _ when header.StartsWith("RIFF"u8) && header[8..].StartsWith("WEBP"u8) => "webp",
        _ => null,
    };

    [GeneratedRegex(@"\A[0-9a-f]{32}\.(jpg|png|webp)\z")]
    private static partial Regex KeyFormat();
}
