using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using Testimonials.Api.Email;

namespace Testimonials.Api.Tests.Support;

public class TestMailbox : IEmailSender
{
    private readonly ConcurrentQueue<EmailMessage> _messages = new();

    public Task SendAsync(EmailMessage message, CancellationToken ct = default)
    {
        _messages.Enqueue(message);
        return Task.CompletedTask;
    }

    public IReadOnlyList<EmailMessage> To(string email) => [.. _messages.Where(m => m.To == email)];

    /// <summary>The query parameters of the link in the latest email to this address.</summary>
    public Dictionary<string, string> LatestLink(string email)
    {
        var link = Regex.Match(To(email)[^1].Body, @"https?://\S+\?\S+").Value;
        return new Uri(link).Query.TrimStart('?').Split('&')
            .Select(pair => pair.Split('=', 2))
            .ToDictionary(pair => pair[0], pair => Uri.UnescapeDataString(pair[1]));
    }
}

/// <summary>The real clock, plus an offset that tests can move.</summary>
public class TestClock : TimeProvider
{
    public TimeSpan Offset { get; set; }
    public override DateTimeOffset GetUtcNow() => base.GetUtcNow() + Offset;
}
