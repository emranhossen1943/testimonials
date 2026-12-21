using System.Net;
using System.Text.Json;

namespace Testimonials.Api.Tests.Support;

public static class Submission
{
    public static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0, 1, 2, 3, 4];

    /// <summary>A valid submission. Pass null for a field to leave it out, or a value to add or replace it.</summary>
    public static MultipartFormDataContent Form(byte[]? photo = null, params (string Name, string? Value)[] changes)
    {
        var fields = new Dictionary<string, string?>
        {
            ["text"] = "Guests are still talking about it! 🎂", ["rating"] = "5", ["customerName"] = "মায়া রহমান", ["customerEmail"] = "maya@mail.example",
        };
        foreach (var (name, value) in changes) fields[name] = value;

        var form = new MultipartFormDataContent();
        foreach (var (name, value) in fields)
            if (value is not null) form.Add(new StringContent(value), name);
        if (photo is not null) form.Add(new ByteArrayContent(photo), "photo", "photo.jpg");
        return form;
    }

    public static Task<HttpResponseMessage> SubmitAsync(this HttpClient http, JsonElement space, MultipartFormDataContent? form = null) =>
        http.PostAsync($"/api/public/spaces/{space.Text("slug")}/testimonials", form ?? Form());

    public static async Task SubmitOkAsync(this HttpClient http, JsonElement space, params (string Name, string? Value)[] changes) =>
        await (await http.SubmitAsync(space, Form(null, changes))).ExpectAsync(HttpStatusCode.NoContent);
}
