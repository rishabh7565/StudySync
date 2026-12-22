import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import { badRequest, notFound } from '../utils/ApiError.js';

export async function assertSubjectOwnership(userId, subjectId) {
  if (!subjectId) return null;
  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw notFound('Referenced subject was not found in your account.');
  }
  return subject;
}

export async function assertTopicOwnership(userId, topicId, expectedSubjectId = null) {
  if (!topicId) return null;
  const topic = await Topic.findOne({ _id: topicId, userId });
  if (!topic) {
    throw notFound('Referenced topic was not found in your account.');
  }
  if (expectedSubjectId && String(topic.subjectId) !== String(expectedSubjectId)) {
    throw badRequest('Selected topic does not belong to the selected subject.');
  }
  return topic;
}

export async function assertTaskOwnership(userId, taskId) {
  if (!taskId) return null;
  const task = await Task.findOne({ _id: taskId, userId });
  if (!task) {
    throw notFound('Referenced task was not found in your account.');
  }
  return task;
}
