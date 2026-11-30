
function validTimezone(timezone) {
  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone
    }).format(new Date());

    return true;
  } catch {
    return false;
  }
}

function validateInterviewPayload(body = {}) {
  const {
    startAt,
    endAt,
    interviewAt,
    dateTime,
    interviewDateTime,
    timezone = "Asia/Kolkata",
    meetingLink = ""
  } = body;

  const rawStart = startAt || interviewAt || dateTime || interviewDateTime;

  if (typeof rawStart !== "string" || !rawStart.trim()) {
    return { error: "Please select an interview start date and time." };
  }

  if (typeof endAt !== "string" || !endAt.trim()) {
    return { error: "Please select an interview end date and time." };
  }

  // Require ISO timestamps containing a timezone offset.
  const hasTimezone = value =>
    /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);

  if (!hasTimezone(rawStart) || !hasTimezone(endAt)) {
    return {
      error: "Interview dates must include a timezone. Refresh the page and try again."
    };
  }

  const start = new Date(rawStart);
  const end = new Date(endAt);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    return { error: "Please select valid interview dates and times." };
  }

  if (start.getTime() <= Date.now()) {
    return { error: "Interview start time must be in the future." };
  }

  if (end.getTime() <= start.getTime()) {
    return {
      error: "Interview end time must be after the start time."
    };
  }

  if (!validTimezone(timezone)) {
    return { error: "Please provide a valid timezone." };
  }

  if (
    meetingLink &&
    !/^https?:\/\//i.test(meetingLink)
  ) {
    return {
      error: "Meeting link must start with http:// or https://"
    };
  }

  return {
    start,
    end,
    timezone,
    meetingLink
  };
}

function interviewMail(
  item,
  { start, end, timezone, meetingLink, message },
  isReschedule = false
) {
  const formatter = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone
  });

  const formattedStart = formatter.format(start);
  const formattedEnd = formatter.format(end);

  const greeting = `Hello ${item.candidateName},`;

  const introduction = isReschedule
    ? "Your interview has been rescheduled."
    : "You are invited to an interview.";

  const text = [
    greeting,
    "",
    introduction,
    "",
    `Position: ${item.job.title}`,
    `Company: ${item.job.company || "Recruitment Team"}`,
    `Start: ${formattedStart}`,
    `End: ${formattedEnd}`,
    `Timezone: ${timezone}`,
    meetingLink ? `Meeting link: ${meetingLink}` : "",
    "",
    message || "",
    "",
    "Regards,",
    "Recruitment Team"
  ].filter(Boolean).join("\n");

  return {
    to: item.candidateEmail,
    subject: `${
      isReschedule ? "Updated interview details" : "Interview invitation"
    } — ${item.job.title}`,
    text
  };
}

async function deliverInterview(req, res, isReschedule = false) {
  const parsed = validateInterviewPayload(req.body);

  if (parsed.error) {
    return res.status(400).json({
      message: parsed.error
    });
  }

  const id = req.params.id;

  const claimFilter = {
    _id: id,
    interviewInvitationSending: { $ne: true },
    ...(isReschedule
      ? { interviewInvitationSentAt: { $ne: null } }
      : { interviewInvitationSentAt: null })
  };

  const claimed = await Application.findOneAndUpdate(
    claimFilter,
    {
      $set: { interviewInvitationSending: true }
    },
    { new: true }
  );

  if (!claimed) {
    const existing = await Application.findById(id)
      .select("interviewInvitationSentAt interviewInvitationSending");

    if (!existing) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    if (existing.interviewInvitationSending) {
      return res.status(409).json({
        message: "An interview invitation is already being sent. Please wait."
      });
    }

    if (!isReschedule && existing.interviewInvitationSentAt) {
      return res.status(409).json({
        message: "An interview invitation has already been sent. Use Reschedule Interview."
      });
    }

    if (isReschedule && !existing.interviewInvitationSentAt) {
      return res.status(409).json({
        message: "Schedule the first interview before rescheduling."
      });
    }

    return res.status(409).json({
      message: "Interview invitation state changed. Refresh and try again."
    });
  }

  try {
    const item = await Application.findById(id)
      .populate("job", "title company");

    if (!item) {
      await Application.updateOne(
        { _id: id },
        { $set: { interviewInvitationSending: false } }
      );

      return res.status(404).json({
        message: "Application not found"
      });
    }

    // Save the interview details before sending the email.
    item.interviewAt = parsed.start;
    item.interviewTimezone = parsed.timezone;
    item.meetingLink = parsed.meetingLink;
    item.interviewMessage = req.body.message || "";

    // Requires interviewEndAt to exist in the Application schema.
    item.interviewEndAt = parsed.end;

    await item.save();

    // Send email using Resend API.
    const emailResult = await sendMail({
      ...interviewMail(item, parsed, isReschedule),
      idempotencyKey: `interview-${item._id}-${isReschedule ? "reschedule" : "initial"}-${parsed.start.getTime()}`
    });

    item.interviewInvitationSentAt = new Date();
    item.interviewInvitationSending = false;
    item.status = "interview_scheduled";

    await item.save();

    return res.json({
      message: isReschedule
        ? "Interview rescheduled and invitation email accepted by Resend."
        : "Interview scheduled and invitation email accepted by Resend.",
      emailId: emailResult?.id,
      application: item
    });

  } catch (error) {
    await Application.updateOne(
      { _id: id },
      {
        $set: {
          interviewInvitationSending: false
        }
      }
    );

    console.error(
      isReschedule
        ? "Interview reschedule failed:"
        : "Interview scheduling failed:",
      error
    );

    return res.status(502).json({
      message: "Interview details were saved, but the invitation email could not be sent.",
      detail: error.message
    });
  }
}

export async function scheduleInterview(req, res) {
  return deliverInterview(req, res, false);
}

export async function rescheduleInterview(req, res) {
  return deliverInterview(req, res, true);
}
